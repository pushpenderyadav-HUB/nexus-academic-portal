# Nexus Academic Portal

Nexus brings coursework, academic records, mentor communication, and parent–teacher meetings into separate workspaces for participating universities.

- [Open the live portal](https://nexus-academic-portal.web.app/)
- [Read the account and workspace guide](https://nexus-academic-portal.web.app/guide/)

## Source code

The files here are selected browser modules from the live Nexus portal. Use the live portal to try sign-in and connected workspaces.

- [Dashboard](source/dashboard.js), [role labels and navigation](source/config.js), and [icons](source/icons.js) render the academic overview.
- [Sample data](source/data.js) and [local demo state](source/store.js) run against fictional coursework and records.
- [Text review](source/review.js) and its [stylesheet](source/review.css) show how Nexus compares text with a supplied reference and checks common IEEE conventions.

## Getting started

1. Create an account or sign in with Google. Choose your university and role when setting up your profile.
2. Use the invited email address and role if your university requires an enrollment invitation. Verify your email to activate an eligible workspace.
3. Open the tools for your role. A student can connect a mentor using their mentor code. School administrators establish the separate links used for official records and parent access.

## Workspaces

- **Student** — Open assignments, submit project files, read feedback, and view published attendance, grades, examinations, and calendar events. Use Messages to contact a teacher and Official records to open issued letters and grade sheets.
- **Teacher or mentor** — Assign projects and give written feedback for linked learners. Student consent grants access to coursework, submitted files, related calendar entries, and student messages. An administrator-established school link is required for official attendance, grades, Teacher Lab, and parent conversations.
- **Parent** — Browse the university’s parent–teacher meeting schedule. With a school-established learner link, open issued documents and create or follow up on your own mentor queries.
- **Administrator** — Manage university enrollments and school links, oversee academic records, and review attendance correction requests. Administrative access uses a separately provisioned account.

## What you can do

### Coursework and review

Students can upload a project under its assignment and replace it before grading. Supported files include PDF, Word, PowerPoint, spreadsheets, CSV, plain text, PNG and JPEG images, and ZIP archives. The live upload limit is **3 MiB per file**.

Teachers can use **File checks** to extract text from PDF, DOCX, and PPTX files up to **20 MiB**. Scanned PDFs and older Office formats can be reviewed by pasting their text. **Text review** compares supplied text with a reference and checks common IEEE conventions. Similarity and formatting findings are prompts for human review.

### Teacher Lab

For a school-linked learner, an authorized teacher can:

- Preview and import **1–15 attendance rows** from a CSV up to **32 KiB**. Use the headers `date,course,status`, dates in `YYYY-MM-DD` format, and the statuses Present, Absent, Late, or Excused.
- Request a correction from an existing attendance row. Approval applies the change and records the decision together. The log includes the requester, reviewer, and timestamps.
- Issue an absence letter from a recorded absence or excused session, or a signed grade sheet containing **1–6 published grades**. Each document records the authenticated signer, issue time, and Nexus Portal seal. Students and school-linked parents can open issued records and print them or save them as PDFs through the browser.

### Meetings and Copilot

**Calendar** shows upcoming parent–teacher meetings. **Meetings** lets you browse the university schedule by month. Administrators and eligible school-linked teachers can schedule meetings. A meeting can include a participant link for Google Meet, Zoom, Microsoft Teams, or Jitsi. Joining opens the selected conferencing service.

**Nexus Copilot** answers questions using records available to your workspace. General writing and outlining can use an on-device language model when the browser supports it. Built-in guidance is available as a fallback. For an upcoming meeting summary, review the editable text before opening WhatsApp. Choose the recipient and send the message in WhatsApp.

## Architecture

The interface uses HTML, CSS, and JavaScript on Firebase Hosting. Firebase Authentication establishes the signed-in identity and email-verification state. Cloud Firestore stores university schedules, learner records, signed documents, and bounded project-file chunks.

Firestore access rules enforce role, university, learner relationships, and permitted record changes. The role-specific interface exposes the controls relevant to that account. Official records and the change log are backed by authenticated writes. Multi-record updates use transactions where their changes must succeed together.

## Workflow pseudocode

The following describes decisions and state changes at a design level.

### University enrollment

```text
Administrator records the invited email and role for a university.

When a person registers
    Establish an authenticated identity through the sign-in service.
    Match the selected university, email, and role to an active invitation
    whenever the selected university requires one.
    Create a pending profile tied to that identity and university.

When the verified identity returns
    Confirm the signed-in identity and verified email match the pending profile.
    Activate the eligible profile without changing its role or university.
    Open the workspace for that role.
    Establish school learner links through a separate administrator action.
```

### University and learner access

```text
Given a request for a learner record
    Resolve the authenticated account and its active profile.
    Recognize administrator access through its separately provisioned identity.

    For ordinary workspaces
        Keep the request within the account's university.
        Give a student access to their own records.
        Give a school-linked teacher access to official records for that learner.
        Give a consent-linked mentor access to coursework and student queries.
        Give a school-linked parent access to issued documents and their own queries.

    Limit the query to the records permitted by that relationship.
    Recheck authorization when the database evaluates the request.
```

### Attendance imports and corrections

```text
For an attendance import
    Read the selected learner and validate the CSV before displaying a preview.
    Flag invalid dates, unknown statuses, duplicates, and conflicts.
    Show new rows and rows that already match the recorded status.
    Recheck the preview against current records and add valid new rows together.

For a correction to a recorded session
    Save the current status, proposed status, reason, requester, and request time.
    Send the pending request to an administrator.

When the administrator reviews it
    Reload the request and attendance record.
    On approval, check that the original status is still current.
    Save the new attendance status and the attributed decision in one transaction.
    On rejection, save the decision with the current attendance status intact.
```

### Signed academic records

```text
When a school-linked teacher issues a document
    Reload the learner profile and the source attendance or grade records.
    Build the letter from an absence or excused session.
    For a grade sheet, snapshot up to six selected published grades.
    Attach the authenticated signer identity, server time, and Nexus Portal seal.
    Save an issued record that readers can open but cannot edit.

When an authorized recipient opens the document
    Retrieve the saved record from Firestore.
    Present its contents, signer, and record ID in a print layout.
    Let the recipient print the document or save a PDF through the browser.
```

### University meetings and WhatsApp

```text
An authorized organizer selects a university and enters a date and time.
    Check the organizer's access and validate any conferencing link.
    Record the schedule entry with its author and publication time.
    Allow the organizer or an administrator to cancel the published entry.

An active, verified university member opens the schedule.
    Show meetings for their university in the university's time zone.
    Open any participant link in the conferencing service when requested.

When a member asks Copilot for upcoming meetings
    Read that university's schedule and summarize up to five upcoming entries.
    Show an editable WhatsApp preview, which accepts up to 1,500 characters.
    Open WhatsApp with the reviewed text after the member confirms.
    Leave recipient selection and sending to the member in WhatsApp.
```
