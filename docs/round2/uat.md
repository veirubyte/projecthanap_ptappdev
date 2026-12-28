# User Acceptance Testing (UAT) Plan and Record Template (Lab 1.4)

> **Status: Pending live unaided sessions with 2 to 3 real intended users (no synthetic or AI-simulated sessions were fabricated).**
>
> This file prepares the goal-oriented task scripts, facilitator rules, anonymized participant record templates, and blank summary table required by Lab 4 Part B so the team can run real sessions on the deployed HTTPS site and record verified observations only.

- **Target deployed URL:** `https://projecthanap-campus-system.vercel.app`
- **System:** Project HANAP (Campus Lost and Found & Item Tracking)
- **Defect log to link real findings:** [`../testing/defect-log.md`](../testing/defect-log.md)

---

## 1. Facilitator Protocol (Lab 4 Steps 3 to 7)

1. **Recruit real intended users (no groupmates):** Recruit 2 to 3 volunteers matching real Project HANAP roles (for example, CSPC students who use campus spaces and an office staff or security-desk representative).
2. **Briefing before starting:** Tell each participant that the session takes about 15 minutes, that **the system is being tested and not them**, and that **their name will not be recorded**.
3. **Prepare invented-data accounts:** Provide each participant a dedicated test account populated with invented data only (no real student names, IDs, phone numbers, or personal emails).
4. **Stay silent during the task:** One facilitator reads the goal word for word and then says nothing. Do not hint, point, or name any button, tab, or URL. A second team member records silently using the template in Section 3.
5. **What to record:** Completion (`Completed` / `Not completed`), elapsed time (`min s`), every hesitation longer than about 5 seconds, every wrong turn, and every question asked aloud. If a participant is stuck for more than **2 minutes**, mark the task `Not completed` and move on.
6. **Post-task questions:** Afterwards, ask exactly:
   - *"What was confusing?"*
   - *"What did you expect to happen?"*
7. **Post-session triage:** Turn every real finding into a defect or enhancement in [`../testing/defect-log.md`](../testing/defect-log.md) with severity and priority, and link its ID from the participant record. Under the Round 2 code freeze, fix **Critical and P1** items only; place all other findings in [`../../README.md#15-known-limitations`](../../README.md#15-known-limitations) in plain language with the reason.

---

## 2. Goal-Oriented Task Scripts (No Button or Menu Hints)

Read only the goal prompt inside quotes. Never tell participants which button, navigation tab, form field, or URL to use.

### Student / Staff (Report Lost or Found Item and Check Status)
- **Task S1 (Report lost item + check status):**
  > "You misplaced your blue scientific calculator in the library earlier today. Report it to the campus lost-and-found service so others can recognize it, and then find out its current status."
- **Task S2 (Report found item + check status):**
  > "You picked up an unclaimed campus ID lanyard near the main lobby and want to log it with the campus lost-and-found service. Submit the report, then check where it currently stands."

*(Optional extra goal if a third student/staff participant joins:)*
- **Task S3 (Browse and submit a claim inquiry):**
  > "You think one of the items currently listed in the campus lost-and-found service might belong to you. Find a matching item, try starting a claim for it, and check what status the system shows."

### Administrator / Campus Security Personnel (Locate Pending Handover and Review/Verify)
- **Task A1 (Pending handover review and verification):**
  > "A claimant is waiting at the security desk to pick up a found item. Find the oldest handover that is awaiting action, review whether the ownership and physical-receipt requirements are met, and verify what step should happen next."

*(Ensure the seeded test database includes at least one invented pending handover awaiting review before starting Task A1.)*

---

## 3. Anonymized Participant UAT Record Templates

Fill in these records **only** after running real, unaided sessions. Keep participant names out of the repository.

### Participant P1 - `<role, e.g., student, first use (no names)>`
- **Date:** `<YYYY-MM-DD>`
- **Device:** `<phone/laptop, browser>`
- **Task:** `<paste exact goal given, word for word>`
- **Result:** `Completed / Not completed`
- **Time:** `<min s>`

**Observations**
- `<mm:ss>` `<Hesitation >5 s, wrong turn, or question asked aloud>` -> `<DEF-xxx Severity/Priority or Enhancement>`
- `<mm:ss>` `<Observation>` -> `<DEF-xxx Severity/Priority or Enhancement>`

**Afterwards**
- **Confusing:** `"<exact participant quote>"`
- **Expected:** `"<exact participant quote>"`

---

### Participant P2 - `<role, e.g., student or staff, first use (no names)>`
- **Date:** `<YYYY-MM-DD>`
- **Device:** `<phone/laptop, browser>`
- **Task:** `<paste exact goal given, word for word>`
- **Result:** `Completed / Not completed`
- **Time:** `<min s>`

**Observations**
- `<mm:ss>` `<Hesitation >5 s, wrong turn, or question asked aloud>` -> `<DEF-xxx Severity/Priority or Enhancement>`
- `<mm:ss>` `<Observation>` -> `<DEF-xxx Severity/Priority or Enhancement>`

**Afterwards**
- **Confusing:** `"<exact participant quote>"`
- **Expected:** `"<exact participant quote>"`

---

### Participant P3 - `<role, e.g., administrator/security staff, first use (no names)>` *(optional third participant)*
- **Date:** `<YYYY-MM-DD>`
- **Device:** `<phone/laptop, browser>`
- **Task:** `<paste exact goal given, word for word>`
- **Result:** `Completed / Not completed`
- **Time:** `<min s>`

**Observations**
- `<mm:ss>` `<Hesitation >5 s, wrong turn, or question asked aloud>` -> `<DEF-xxx Severity/Priority or Enhancement>`
- `<mm:ss>` `<Observation>` -> `<DEF-xxx Severity/Priority or Enhancement>`

**Afterwards**
- **Confusing:** `"<exact participant quote>"`
- **Expected:** `"<exact participant quote>"`

---

## 4. UAT Summary Table (Blank - Fill After Live Sessions)

| Metric | Value |
| --- | --- |
| Participants (role mix, non-groupmates) | `<pending>` |
| Tasks attempted | `<pending>` |
| Tasks completed | `<pending>` |
| Completion rate | `<pending>` |
| Median time per task | `<pending>` |
| Worst finding observed | `<pending>` |
| Defects / enhancements produced (linked to `defect-log.md`) | `<pending>` |
| Changes made after UAT (Critical/P1 only under freeze) | `<pending>` |

---

## 5. Findings-to-Defect-Log Tracker (Blank - Fill After Live Sessions)

| Participant | Timestamp | Short Finding Summary | Defect / Issue ID | Severity / Priority | Freeze Action (`Fixed` / `Known issues`) |
| --- | --- | --- | --- | --- | --- |
| `<pending>` | `<pending>` | `<pending>` | `<pending>` | `<pending>` | `<pending>` |
