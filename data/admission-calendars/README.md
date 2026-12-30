# Admission Important Dates Calendar — Maintenance Guide

Each admission guide page loads its own independent JSON file from this directory via `js/admission-calendar.js`. Updating one file never affects the other five pages.

## Files

- `paramedical.json` — Paramedical (TN Medical Selection Committee)
- `agriculture.json` — Agriculture (TNAU)
- `veterinary.json` — Veterinary (TANUVAS)
- `law.json` — Law (TNDALU)
- `arts-science.json` — Arts & Science (DCE / TNGASA)
- `medical.json` — Medical (NTA NEET UG / MCC AIQ / TN State Quota)

## Event Schema

```json
{
  "id": "unique-event-id",
  "academicYear": "2027-2028",
  "group": "ug-degree",
  "title": "Application Closing Date",
  "category": "application_deadline",
  "startDate": "2027-06-30",
  "endDate": null,
  "status": "confirmed",
  "authority": "TN Medical Selection Committee",
  "officialUrl": "https://tnmedicalselection.net/",
  "description": "Short student-friendly description.",
  "sourceTitle": "Official Prospectus 2027–28",
  "sourcePublishedDate": "2027-05-15",
  "lastVerifiedAt": "2027-05-16"
}
```

## How to Update

1. **Add an event:** Append a new object to `events` using an existing `group` id from the file's `groups` array.
2. **Update an event date:** Set `startDate` (and `endDate` if applicable) as `YYYY-MM-DD`, change `status` to `"confirmed"`, and fill `sourceTitle`, `sourcePublishedDate`, and `lastVerifiedAt`.
3. **Mark an event completed:** Set `"status": "completed"` (past dates also automatically stop triggering countdowns).
4. **Update an admission cycle:** Update `activeCycle` and the `cycles` array status (`"awaiting_official_notification"`, `"active"`, or `"completed"`).
5. **Never add unofficial predictions:** Leave `startDate: null` and `status: "awaiting_official_notification"` until the official authority publishes the exact date.
