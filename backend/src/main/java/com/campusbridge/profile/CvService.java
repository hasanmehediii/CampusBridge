package com.campusbridge.profile;

import com.campusbridge.common.ApiException;
import com.campusbridge.common.audit.AuditService;
import com.campusbridge.common.storage.StoragePort;
import com.campusbridge.identity.CurrentUser;
import com.campusbridge.identity.Role;
import com.campusbridge.profile.dto.CvDtos.CvFileResponse;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Clock;
import java.util.HexFormat;
import java.util.List;
import java.util.UUID;

/**
 * Private PDF CVs. Only the owning student uploads, lists, downloads and deletes them here. Recruiter access will
 * go through the application snapshot (recruitment module) and must call {@link #openForApplication}.
 */
@Service
public class CvService {

    static final int MAX_CVS_PER_STUDENT = 5;
    private static final byte[] PDF_SIGNATURE = "%PDF-".getBytes(StandardCharsets.US_ASCII);

    private final CvFileRepository cvs;
    private final StoragePort storage;
    private final AuditService audit;
    private final Clock clock;
    private final long maxBytes;

    public CvService(CvFileRepository cvs, StoragePort storage, AuditService audit, Clock clock,
                     @Value("${campusbridge.storage.max-cv-bytes}") long maxBytes) {
        this.cvs = cvs;
        this.storage = storage;
        this.audit = audit;
        this.clock = clock;
        this.maxBytes = maxBytes;
    }

    @Transactional
    public CvFileResponse upload(CurrentUser user, MultipartFile file) {
        requireStudent(user);
        if (file == null || file.isEmpty()) {
            throw ApiException.badRequest("INVALID_FILE", "Choose a PDF file to upload");
        }
        if (file.getSize() > maxBytes) {
            throw new ApiException(HttpStatus.PAYLOAD_TOO_LARGE, "FILE_TOO_LARGE", "The CV must be 5 MB or smaller");
        }
        byte[] bytes = read(file);
        if (!isPdf(bytes)) {
            throw ApiException.badRequest("INVALID_FILE", "The CV must be a PDF file");
        }
        return store(user.id(), file.getOriginalFilename(), bytes);
    }

    /**
     * For the demo seed only: stores a server-generated synthetic PDF for a student, with the same checks as an
     * upload. Must run inside a transaction.
     */
    @Transactional(propagation = org.springframework.transaction.annotation.Propagation.MANDATORY)
    public CvFileResponse storeSynthetic(UUID studentId, String fileName, byte[] bytes) {
        if (bytes.length == 0 || bytes.length > maxBytes || !isPdf(bytes)) {
            throw new IllegalArgumentException("Synthetic CV must be a PDF within the size limit");
        }
        return store(studentId, fileName, bytes);
    }

    private CvFileResponse store(UUID studentId, String originalName, byte[] bytes) {
        if (cvs.countByStudentId(studentId) >= MAX_CVS_PER_STUDENT) {
            throw ApiException.conflict("CV_LIMIT_REACHED",
                    "You can keep up to " + MAX_CVS_PER_STUDENT + " CVs. Delete one first");
        }
        UUID id = UUID.randomUUID();
        String key = id + ".pdf";
        CvFile cv = new CvFile(id, studentId, key, safeName(originalName), bytes.length, sha256(bytes),
                clock.instant());
        cvs.saveAndFlush(cv);
        audit.record(studentId, "CV_UPLOADED", "CV_FILE", id, null);
        storage.put(key, bytes);
        afterRollback(() -> storage.delete(key));
        return toResponse(cv);
    }

    @Transactional(readOnly = true)
    public List<CvFileResponse> listOwn(CurrentUser user) {
        requireStudent(user);
        return cvs.findByStudentIdOrderByCreatedAtDesc(user.id()).stream().map(CvService::toResponse).toList();
    }

    /** Owner download. Anyone else, including admins, gets 404. */
    @Transactional(readOnly = true)
    public CvDownload openOwn(CurrentUser user, UUID cvId) {
        CvFile cv = cvs.findById(cvId)
                .filter(found -> user.is(Role.STUDENT) && found.getStudentId().equals(user.id()))
                .orElseThrow(() -> ApiException.notFound("CV"));
        return open(cv);
    }

    /**
     * For the recruitment module: opens a CV that was submitted with an application. The caller must already have
     * checked that the user is an approved member of the job's organization and that the application references
     * this CV.
     */
    @Transactional(readOnly = true)
    public CvDownload openForApplication(UUID cvId) {
        return open(cvs.findById(cvId).orElseThrow(() -> ApiException.notFound("CV")));
    }

    /** For the recruitment module: checks that a student owns a CV before it is attached to an application. */
    @Transactional(readOnly = true)
    public void requireOwnedBy(UUID cvId, UUID studentId) {
        if (cvs.findByIdAndStudentId(cvId, studentId).isEmpty()) {
            throw ApiException.notFound("CV");
        }
    }

    @Transactional
    public void deleteOwn(CurrentUser user, UUID cvId) {
        requireStudent(user);
        CvFile cv = cvs.findByIdAndStudentId(cvId, user.id()).orElseThrow(() -> ApiException.notFound("CV"));
        cvs.delete(cv);
        try {
            // An application snapshot references this CV (foreign key, no cascade): keep it.
            cvs.flush();
        } catch (DataIntegrityViolationException e) {
            throw ApiException.conflict("CV_IN_USE",
                    "This CV was sent with a job application, so it cannot be deleted");
        }
        audit.record(user.id(), "CV_DELETED", "CV_FILE", cvId, null);
        String key = cv.getStorageKey();
        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
            @Override
            public void afterCommit() {
                storage.delete(key);
            }
        });
    }

    private CvDownload open(CvFile cv) {
        try {
            return new CvDownload(cv.getOriginalName(), cv.getSizeBytes(), storage.open(cv.getStorageKey()));
        } catch (StoragePort.StoredFileMissingException e) {
            throw ApiException.notFound("CV file");
        }
    }

    private static void requireStudent(CurrentUser user) {
        if (!user.is(Role.STUDENT)) {
            throw ApiException.forbidden("Only students manage CVs");
        }
    }

    private static void afterRollback(Runnable action) {
        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
            @Override
            public void afterCompletion(int status) {
                if (status != STATUS_COMMITTED) {
                    action.run();
                }
            }
        });
    }

    private static byte[] read(MultipartFile file) {
        try {
            return file.getBytes();
        } catch (IOException e) {
            throw ApiException.badRequest("INVALID_FILE", "The file could not be read");
        }
    }

    static boolean isPdf(byte[] bytes) {
        if (bytes.length < PDF_SIGNATURE.length + 1) {
            return false;
        }
        for (int i = 0; i < PDF_SIGNATURE.length; i++) {
            if (bytes[i] != PDF_SIGNATURE[i]) {
                return false;
            }
        }
        return true;
    }

    /** Keeps only the last path segment, drops control characters and forces a .pdf name of at most 255 chars. */
    static String safeName(String original) {
        String name = original == null ? "" : original;
        name = name.substring(Math.max(name.lastIndexOf('/'), name.lastIndexOf('\\')) + 1);
        name = name.replaceAll("[\\p{Cntrl}\"]", "").strip();
        if (name.isEmpty() || name.equals(".pdf")) {
            name = "cv.pdf";
        }
        if (!name.toLowerCase().endsWith(".pdf")) {
            name = name + ".pdf";
        }
        if (name.length() > 255) {
            name = name.substring(0, 251) + ".pdf";
        }
        return name;
    }

    private static String sha256(byte[] bytes) {
        try {
            return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(bytes));
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }

    private static CvFileResponse toResponse(CvFile cv) {
        return new CvFileResponse(cv.getId(), cv.getOriginalName(), cv.getSizeBytes(), cv.getMimeType(),
                cv.getCreatedAt());
    }

    public record CvDownload(String fileName, long sizeBytes, InputStream content) {
    }
}
