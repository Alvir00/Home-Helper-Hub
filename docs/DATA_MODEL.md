# Meraki data model and access rules

The schema lives in `lib/db/src/schema` and is versioned through Drizzle
migrations in `lib/db/drizzle`. Baseline tables were created in `0000_init.sql`;
the marketplace fields were added in `0001_curly_tyger_tiger.sql`.

## Entities

| Entity | Table | Notes |
| --- | --- | --- |
| Service | `services` | Bilingual names/descriptions, categories, pricing type, base/hourly price, duration, minimum hours, active flag and sort order. |
| Provider | `workers` | Linked `user_id`, contact details, documents, verification status, availability, area, rating/review/job totals, earnings and balance. |
| Booking | `bookings` | Stable `booking_number`, customer/provider/service snapshots, status, booking type, date + time slot, address/area/lat/lng, base/discount/total amounts, payment method/status, coupon, timestamps and cancellation reason. |
| Review | `reviews` | Booking, customer, provider, service name, 1–5 rating, comment and flag for moderation. |
| Coupon | `coupons` | Code, discount type/value, cap, minimum order, usage limit/count, validity window, active flag and applicable services. |
| Subscription plan | `subscription_plans` | Frequency, hours per visit, visits per month, discount percentage, monthly price, popular and active flags. |
| Notification | `notifications` | User, title, message, type, optional booking link, action URL and read flag. |

Existing column names that already carried the same meaning are kept as aliases:
`price_per_hour` is the hourly rate, `duration_hours` is the estimated
duration, `completed_bookings` is total jobs, `bookings_per_month` is visits per
month, `discount_percent` is discount percentage and `popular` is `is_popular`.

## Access rules

The API enforces record-level access on every request. `requireAuth` loads the
signed-in user; handlers then scope queries to that user or to the admin role:

- **Admin** — full read/write access to all records through `/api/dashboard/admin/*`.
- **Customer** — can read and change only their own bookings, reviews and
  notifications. Booking creation always sets `user_id` from the session, never
  from the request body. Cancelling a booking verifies `bookings.user_id`.
- **Provider** — the provider profile is owned by its `user_id`; only an admin
  can change verification status, availability or earnings. Provider-facing
  endpoints will be scoped to that `user_id` as they are added.
- **Public** — active services, approved providers and subscription plans are
  readable without a session. All writes require admin privileges.

Notifications are additionally filtered by `user_id` on the list, mark-read and
read-all endpoints, and the realtime stream only registers a listener for the
caller's own id.

For a multi-instance deployment, replace the in-process notification event
emitter with a shared pub/sub service; the API contract stays the same.
