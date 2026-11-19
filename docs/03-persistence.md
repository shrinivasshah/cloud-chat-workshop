# 03: Shared history, volumes and the publish gap

Run the Compose command in the README, `npm run test:integration`, then `npm run test:persistence`. The persistence test creates its own room, recreates only the workshop Postgres container, restarts both workshop backends and verifies the same message remains accessible from both. It never removes a volume.

A POST transaction inserts the message and an outbox event together. Each backend polls pending events with `FOR UPDATE SKIP LOCKED`; one claims a row, waits for RabbitMQ publisher confirmation, marks it published and commits. A crash after publish but before commit can duplicate an event, so the UI deduplicates by ID. This closes the database-commit/publish gap but does not promise exactly-once delivery. No retention/pruning job is implemented in this teaching lab.

History is a room-scoped, parameterized SQL query for the newest 100 messages. Subscribe first, then fetch and merge history. This is a bounded recovery snapshot, not an unlimited replay log or a strict concurrent global ordering guarantee. The `(room, created_at, id)` index serves this query; display ordering is timestamp then ID. Each browser merges live/HTTP/history copies by ID.

`postgres` is a service DNS name on the Compose network. `postgres-data` is a named volume. Container identity and durable data are different things. Never run `docker compose down -v` unless you intend to lose the lab's data.

## Databases and cloud services: comparisons only

- PostgreSQL: relational constraints, SQL transactions, joins and deliberate indexes. Good for room membership and history with clear consistency needs.
- MongoDB: document-oriented modeling can keep related message metadata together; indexes and cross-document transaction choices still matter. A document store does not remove schema or access-pattern design.
- DynamoDB: partition/sort key and throughput/access-pattern design come first. A possible key is room plus timestamp/message ID; hot rooms, pagination and consistency choices require explicit planning.
- SNS: pub/sub fan-out. Compare an SNS topic delivering to a distinct SQS queue per backend consumer/service, not treating one shared SQS queue as broadcast.
- SQS: competing queue workers and visibility-timeout/redelivery concerns. FIFO adds ordering/deduplication features with specific limits; it is not blanket end-to-end exactly-once processing.

No MongoDB, DynamoDB, SNS or SQS instance is created. Official starting points: https://www.postgresql.org/docs/current/tutorial.html, https://www.mongodb.com/docs/manual/data-modeling/, https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/bp-modeling-nosql.html, https://docs.aws.amazon.com/sns/latest/dg/welcome.html and https://docs.aws.amazon.com/AWSSimpleQueueService/latest/SQSDeveloperGuide/welcome.html.
