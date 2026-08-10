package kr.ac.knue.cms.common.api;

import java.time.Instant;
import java.util.Map;

public record ApiError(boolean success, Map<String,Object> meta, String message, Map<String,String> fields) {
  public static ApiError of(String message) { return new ApiError(false, Map.of("timestamp", Instant.now().toString()), message, Map.of()); }
  public static ApiError fields(String message, Map<String,String> fields) { return new ApiError(false, Map.of("timestamp", Instant.now().toString()), message, fields); }
}
