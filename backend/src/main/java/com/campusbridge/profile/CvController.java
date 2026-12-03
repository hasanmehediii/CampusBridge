package com.campusbridge.profile;

import com.campusbridge.identity.AuthenticatedUser;
import com.campusbridge.profile.CvService.CvDownload;
import com.campusbridge.profile.dto.CvDtos.CvFileResponse;
import org.springframework.core.io.InputStreamResource;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.UUID;

@RestController
public class CvController {

    private final CvService service;

    public CvController(CvService service) {
        this.service = service;
    }

    @PostMapping(path = "/api/v1/students/me/cvs", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    CvFileResponse upload(@RequestPart("file") MultipartFile file,
                          @AuthenticationPrincipal AuthenticatedUser principal) {
        return service.upload(principal.currentUser(), file);
    }

    @GetMapping("/api/v1/students/me/cvs")
    List<CvFileResponse> list(@AuthenticationPrincipal AuthenticatedUser principal) {
        return service.listOwn(principal.currentUser());
    }

    @DeleteMapping("/api/v1/students/me/cvs/{cvId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void delete(@PathVariable UUID cvId, @AuthenticationPrincipal AuthenticatedUser principal) {
        service.deleteOwn(principal.currentUser(), cvId);
    }

    @GetMapping("/api/v1/cvs/{cvId}")
    ResponseEntity<InputStreamResource> download(@PathVariable UUID cvId,
                                                 @AuthenticationPrincipal AuthenticatedUser principal) {
        return pdfAttachment(service.openOwn(principal.currentUser(), cvId));
    }

    /** Shared by any controller that streams a CV: attachment, PDF type, no caching. */
    public static ResponseEntity<InputStreamResource> pdfAttachment(CvDownload cv) {
        return ResponseEntity.ok()
                .contentType(MediaType.APPLICATION_PDF)
                .contentLength(cv.sizeBytes())
                .cacheControl(CacheControl.noStore().cachePrivate())
                .header(HttpHeaders.CONTENT_DISPOSITION, contentDisposition(cv.fileName()))
                .body(new InputStreamResource(cv.content()));
    }

    /** ASCII fallback name plus the RFC 6266 UTF-8 name. Spring Security already adds nosniff. */
    static String contentDisposition(String fileName) {
        String ascii = fileName.replaceAll("[^ -~]", "_").replace("\\", "_").replace("\"", "_");
        String utf8 = URLEncoder.encode(fileName, StandardCharsets.UTF_8).replace("+", "%20");
        return "attachment; filename=\"" + ascii + "\"; filename*=UTF-8''" + utf8;
    }
}
