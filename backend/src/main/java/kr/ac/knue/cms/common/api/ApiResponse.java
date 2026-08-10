package kr.ac.knue.cms.common.api;

import java.time.Instant;
import java.util.Map;

public record ApiResponse(boolean success, Map<String,Object> meta, Object data) {
  public static ApiResponse ok(Object data) { return new ApiResponse(true, Map.of("timestamp", Instant.now().toString()), data); }
}
