package kr.ac.knue.cms.common.api;

import java.util.Map;

public class ValidationException extends RuntimeException {
  private final Map<String,String> fields;
  public ValidationException(String message, Map<String,String> fields) { super(message); this.fields = fields; }
  public Map<String,String> fields() { return fields; }
}
