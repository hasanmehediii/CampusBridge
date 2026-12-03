package com.campusbridge.integration;

import com.jayway.jsonpath.JsonPath;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

import org.springframework.test.web.servlet.request.MockMvcRequestBuilders;

/**
 * A browser-like client: one session, and the real CSRF token fetched from GET /api/v1/auth/csrf before each
 * mutation, as the React client does. No test-only CSRF bypass.
 */
public class ApiClient {

    private final MockMvc mvc;
    private final MockHttpSession session = new MockHttpSession();

    ApiClient(MockMvc mvc) {
        this.mvc = mvc;
    }

    public MockHttpSession session() {
        return session;
    }

    public ResultActions get(String path) throws Exception {
        return mvc.perform(withSession(MockMvcRequestBuilders.get(path)));
    }

    public ResultActions post(String path, String json) throws Exception {
        return mvc.perform(withCsrf(withJson(MockMvcRequestBuilders.post(path), json)));
    }

    public ResultActions patch(String path, String json) throws Exception {
        return mvc.perform(withCsrf(withJson(MockMvcRequestBuilders.patch(path), json)));
    }

    public ResultActions put(String path, String json) throws Exception {
        return mvc.perform(withCsrf(withJson(MockMvcRequestBuilders.put(path), json)));
    }

    public ResultActions upload(String path, String fileName, String contentType, byte[] bytes) throws Exception {
        var request = MockMvcRequestBuilders.multipart(path)
                .file(new org.springframework.mock.web.MockMultipartFile("file", fileName, contentType, bytes));
        return mvc.perform(withCsrf(request));
    }

    public ResultActions uploadWithoutCsrf(String path, String fileName, byte[] bytes) throws Exception {
        var request = MockMvcRequestBuilders.multipart(path)
                .file(new org.springframework.mock.web.MockMultipartFile("file", fileName, "application/pdf", bytes));
        return mvc.perform(withSession(request));
    }

    public ResultActions delete(String path) throws Exception {
        return mvc.perform(withCsrf(MockMvcRequestBuilders.delete(path)));
    }

    /** A mutation without the CSRF header, for negative tests. */
    public ResultActions postWithoutCsrf(String path, String json) throws Exception {
        return mvc.perform(withSession(withJson(MockMvcRequestBuilders.post(path), json)));
    }

    public ResultActions registerStudent(String email, String name) throws Exception {
        return post("/api/v1/auth/register/student", """
                {"email":"%s","password":"correct-horse-battery","fullName":"%s"}
                """.formatted(email, name));
    }

    public ResultActions registerRecruiter(String email, String orgName) throws Exception {
        return post("/api/v1/auth/register/recruiter", """
                {"email":"%s","password":"correct-horse-battery","fullName":"Recruiter %s",
                 "organizationName":"%s","organizationWebsite":"https://example.org"}
                """.formatted(email, orgName, orgName));
    }

    public ResultActions login(String email, String password) throws Exception {
        return post("/api/v1/auth/login", """
                {"email":"%s","password":"%s"}
                """.formatted(email, password));
    }

    private MockHttpServletRequestBuilder withSession(MockHttpServletRequestBuilder builder) {
        return builder.session(session);
    }

    private static MockHttpServletRequestBuilder withJson(MockHttpServletRequestBuilder builder, String json) {
        return builder.contentType(MediaType.APPLICATION_JSON).content(json == null ? "" : json);
    }

    private MockHttpServletRequestBuilder withCsrf(MockHttpServletRequestBuilder builder) throws Exception {
        String body = mvc.perform(MockMvcRequestBuilders.get("/api/v1/auth/csrf").session(session)).andReturn().getResponse()
                .getContentAsString();
        String header = JsonPath.read(body, "$.headerName");
        String token = JsonPath.read(body, "$.token");
        return withSession(builder).header(header, token);
    }
}
