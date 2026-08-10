package kr.ac.knue.cms.common.api;

import jakarta.servlet.http.HttpServletRequest;
import java.util.LinkedHashMap;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.FieldError;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.MissingServletRequestParameterException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

@RestControllerAdvice
public class GlobalExceptionHandler {
  @ExceptionHandler(ValidationException.class)
  ResponseEntity<ApiError> validation(ValidationException ex) { return ResponseEntity.badRequest().body(ApiError.fields(ex.getMessage(), ex.fields())); }

  @ExceptionHandler(MethodArgumentNotValidException.class)
  ResponseEntity<ApiError> methodValidation(MethodArgumentNotValidException ex) {
    Map<String,String> fields = new LinkedHashMap<>();
    for (FieldError e : ex.getBindingResult().getFieldErrors()) fields.put(e.getField(), e.getDefaultMessage());
    return ResponseEntity.badRequest().body(ApiError.fields("입력값을 확인하세요.", fields));
  }

  @ExceptionHandler(MissingServletRequestParameterException.class)
  ResponseEntity<ApiError> missing(MissingServletRequestParameterException ex) {
    return ResponseEntity.badRequest().body(ApiError.fields("필수 파라미터가 누락되었습니다.", Map.of(ex.getParameterName(), "필수입니다.")));
  }

  @ExceptionHandler(NotFoundException.class)
  ResponseEntity<ApiError> notFound(NotFoundException ex) { return ResponseEntity.status(HttpStatus.NOT_FOUND).body(ApiError.of(ex.getMessage())); }

  @ExceptionHandler(Exception.class)
  ResponseEntity<ApiError> unexpected(Exception ex, HttpServletRequest request) {
    return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(ApiError.of("요청 처리 중 오류가 발생했습니다."));
  }
}
