# RSVP ownership and ticket page tests (Module 3)

| ID | Steps | Expected | Result (Pass/Fail) |
|---|---|---|---|
| TC-TKT-01 | Not logged in, RSVP Yes with a new email | Saved, QR and ticket link shown | |
| TC-TKT-02 | In a private window, RSVP again with the same email | Refused: "This email already has an RSVP..." | |
| TC-TKT-03 | Open the ticket link, change to No | Saved, QR disappears | |
| TC-TKT-04 | Register with that email, open the old ticket link | Link does not work | |
| TC-TKT-05 | Open My RSVPs, change to Yes | Saved, QR shown | |
| TC-TKT-06 | Another account RSVPs with that email | Refused: belongs to another account | |
| TC-TKT-07 | RSVP, then in a new tab of the same browser use the same email with another name | Refused, first name and answer unchanged | |
