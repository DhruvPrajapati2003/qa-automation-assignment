# Restful-Booker API – observations (bonus)

The API documentation (https://restful-booker.herokuapp.com/apidoc/index.html) describes the endpoints but gives almost no
validation rules or error contracts. Restful-Booker is also a **deliberately imperfect practice API**. So the points below
are written as *observations / questions for the team*, not as confirmed defects. Each one is pinned down by a test
(`tests/api/booking-negative.spec.ts` or `tests/api/booking-observations.spec.ts`) so a change in behaviour is noticed.

All evidence was captured on 2026-12-05 with plain HTTP calls (status, content-type, body).

| # | Request | Actual response | What I would normally expect | Is it a defect? |
|---|---|---|---|---|
| A-1 | `POST /auth` with a wrong password | `200 OK` `{"reason":"Bad credentials"}` | `401 Unauthorized` | Unusual but **documented** behaviour. Clients must check for `token` in the body, not the status code. Not raised as a bug; test asserts there is no `token`. |
| A-2 | `DELETE /booking/{id}` (success) | `201 Created` body `Created` | `200 OK` or `204 No Content` | **Documented** in the API docs (`HTTP/1.1 201 Created`). Not a defect, but semantically odd. |
| A-3 | `POST /booking` with only `{"firstname":"x"}` | `500 Internal Server Error` | `400 Bad Request` with the list of missing fields | **Likely defect**: a validation error should never surface as a 500 (server error). It also makes monitoring noisy. |
| A-4 | `POST /booking` with `"totalprice":"abc"` | `200 OK`, booking stored with `"totalprice": null` | `400 Bad Request` | **Likely defect / data-quality risk**: invalid input is silently accepted and the price is lost. |
| A-5 | `POST /booking` with `checkout` (2027-01-01) **before** `checkin` (2027-02-01) | `200 OK`, booking created | `400 Bad Request` | **Business-rule question**: no rule is documented, so I would ask the product owner before calling it a bug. |
| A-6 | `PUT` / `PATCH` / `DELETE /booking/999999999` (id does not exist, valid token) | `405 Method Not Allowed` | `404 Not Found` | **Unusual**: 405 means "this method is not supported on this URL", which is misleading. `GET` on the same id correctly returns 404. |
| A-7 | `DELETE` the same booking twice | 1st: `201`, 2nd: `405` | 2nd: `404` | Same cause as A-6. |
| A-8 | `PUT /booking/{id}` with an incomplete body | `400 Bad Request` | `400` | ✅ Correct – contrast with A-3 where `POST` returns 500 for the same kind of problem (inconsistent). |
| A-9 | Error bodies (`Forbidden`, `Not Found`, `Bad Request`) | `text/plain` | JSON error object | Minor consistency point: success responses are JSON, errors are plain text. |

### Raw evidence (excerpt)
```
auth bad              200 application/json | {"reason":"Bad credentials"}
create missing field  500 text/plain       | Internal Server Error
create wrong types    200 application/json | {"bookingid":1758,"booking":{...,"totalprice":null,...}}
create checkout<checkin 200 application/json | {"bookingid":1762,"booking":{...,"bookingdates":{"checkin":"2027-02-01","checkout":"2027-01-01"}}}
put missing           405 text/plain       | Method Not Allowed
patch missing         405 text/plain       | Method Not Allowed
delete ok             201 text/plain       | Created
get after delete      404 text/plain       | Not Found
delete again          405 text/plain       | Method Not Allowed
```
(The two records created while exploring, 1758 and 1762, were deleted afterwards.)

### Other notes
* The public instance is shared and **resets periodically**, and other people create data in it. Tests therefore use
  unique names (`Auto-<uuid>`) and never assume the total number of bookings.
* `GET /booking` lists every booking id; on a busy day this can be large, so tests filter by name where possible.
