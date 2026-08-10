package kr.ac.knue.cms.auth;

import java.util.List;
import java.util.Map;

public interface PersonnelInformationPort {
  List<Map<String,Object>> listSnapshots(Map<String,Object> filters);
}
