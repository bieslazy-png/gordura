# Security Specification - Pulse Fitness

## Data Invariants
1. A workout must have a valid `userId` matching the authenticated user.
2. `duration` and `calories` must be non-negative numbers.
3. `timestamp` must be a valid timestamp (enforced by server `request.time` on creation).
4. `type` must be one of the allowed categories.

## The Dirty Dozen Payloads
1. Create a workout for a different `userId`. (Denied)
2. Create a workout with negative `duration`. (Denied)
3. Create a workout with a `duration` exceeding 1440 minutes (24h). (Denied)
4. Update a workout to change the `userId`. (Denied)
5. Update a workout to change the `createdAt` timestamp. (Denied)
6. Delete a workout belonging to another user. (Denied)
7. List all workouts without filtering by `userId`. (Denied)
8. Inject a 1MB string into the `notes` field. (Denied)
9. Create a workout with a future timestamp (forced to server time). (Denied)
10. Update the `type` to an invalid category (e.g., 'Sleeping'). (Denied)
11. Read a specific workout document by ID without being the owner. (Denied)
12. Create a workout with more than 10,000 calories (unrealistic). (Denied)
