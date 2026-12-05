package com.example.Proyecto_Viajo.controller;

import jakarta.servlet.http.HttpServletRequest;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
public class CsrfController {

  @GetMapping("/api/csrf")
  public Map<String, String> consultar(HttpServletRequest request) {
    var csrf = (CsrfToken) request.getAttribute(CsrfToken.class.getName());
    return Map.of("headerName", csrf.getHeaderName(), "token", csrf.getToken());
  }
}
