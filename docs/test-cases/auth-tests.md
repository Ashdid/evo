\# Authentication test results (Member 1)



Module: Authentication, Increment 1

Tool: Thunder Client (VS Code) and phpMyAdmin



| ID | Test | Expected | Actual | Result |

|---|---|---|---|---|

| TC-AUTH-01 | Register with valid data | 201, user id returned | 201 Created | Pass |

| TC-AUTH-02 | Register with same email | 409 | 409 | Pass |

| TC-AUTH-03 | Register without password | 400 | 400 | Pass |

| TC-AUTH-04 | 5-character password | 400 | 400 | Pass |

| TC-AUTH-05 | Check password\_hash in Users | Scrambled hash | Hash starts with $2b$10$ | Pass |

| TC-AUTH-06 | Register with role admin | Saved as guest | guest | Pass |

| TC-AUTH-07 | Login with correct password | 200, no hash | 200 OK | Pass |

| TC-AUTH-08 | Login with wrong password | 401, "Invalid email or password" | 401, same message | Pass |

| TC-AUTH-09 | Login with unknown email | 401, same message | 401, same message | Pass |

| TC-AUTH-10 | Check LoginAttempts | One row per attempt | 3 rows: success 1, 0, 0. IP ::ffff:127.0.0.1 (localhost) | Pass |



Screenshots are kept with the team report.

