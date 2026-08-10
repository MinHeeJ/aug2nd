package kr.ac.knue.cms.auth;

import java.util.Map;

public interface AuthenticationPort { Map<String,Object> authenticate(String username, String password); }
