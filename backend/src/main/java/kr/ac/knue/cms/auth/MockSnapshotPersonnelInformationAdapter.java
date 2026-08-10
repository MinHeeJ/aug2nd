package kr.ac.knue.cms.auth;

import java.util.List;
import java.util.Map;
import kr.ac.knue.cms.domain.CommonMapper;
import org.springframework.stereotype.Component;

@Component
public class MockSnapshotPersonnelInformationAdapter implements PersonnelInformationPort {
  private final CommonMapper mapper;
  public MockSnapshotPersonnelInformationAdapter(CommonMapper mapper) { this.mapper = mapper; }
  @Override public List<Map<String,Object>> listSnapshots(Map<String,Object> filters) { return mapper.listUsers(filters); }
}
