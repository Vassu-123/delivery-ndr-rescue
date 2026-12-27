# Discovery Note – Dellivery NDR Rescue

## 1. Problem Understanding

Dellivery handles deliveries for D2C brands. A significant number of Cash on Delivery (COD) shipments fail on the first delivery attempt.

Common Non-Delivery Report (NDR) reasons include:
- Customer not reachable.
- Incorrect or incomplete address.
- Customer requesting a future delivery.
- Customer refusing the shipment.
- COD payment not being ready.

Failed deliveries increase Return to Origin (RTO) costs and create additional work for operations teams.

## 2. Users

**Primary users**
- Last-mile operations team.
- NDR and shipment recovery agents.
- Operations managers.

**Secondary users**
- Customers receiving delivery notifications.
- Brand operations teams.

## 3. Existing Process

1. Courier partners report failed delivery attempts.
2. Operations teams receive NDR records.
3. Agents attempt to contact customers.
4. Agents identify the reason for delivery failure.
5. Customers may provide an updated address or preferred delivery slot.
6. Operations teams coordinate another delivery attempt.
7. Shipment status is updated.

The process can be slow because agents handle many shipments and customer responses may be delayed.

## 4. Proposed Solution

Build an NDR operations platform that helps teams:
- View and analyze NDR events.
- Identify common delivery failure reasons.
- Prioritize shipments for recovery.
- View recovery recommendations.
- Track shipment recovery statuses.
- Monitor operational metrics through a dashboard.

Future versions can add multilingual automated conversations, customer reminders, and external TMS integration.

## 5. Success Metrics

The following metrics should be measured during a pilot:

| Metric | Purpose |
|---|---|
| RTO rate | Measure the percentage of shipments returned to origin |
| Re-attempt success rate | Measure successful deliveries after a failed attempt |
| Contact rate | Measure customers successfully contacted |
| Recovery rate | Measure shipments rescued from RTO |
| Time to resolution | Measure time taken to resolve an NDR |
| Cost per rescued shipment | Measure recovery cost efficiency |

Actual baseline and target values should be established using pilot data.

## 6. Scope

**Current MVP scope**
- Shipment CSV upload.
- NDR dataset analytics.
- Failure reason analysis.
- Recovery recommendations.
- Recovery status tracking.
- Dashboard metrics.

**Future scope**
- Live TMS integration.
- Automated customer conversations.
- Multilingual WhatsApp-style communication.
- Customer reminders and opt-out handling.
- Human agent takeover.
- Automated TMS write-back.
- Conversation evaluation.

## 7. Non-Scope

The current MVP does not claim to:
- Send real WhatsApp messages.
- Automatically contact customers.
- Perform live courier or TMS updates.
- Guarantee successful delivery or prevent every RTO.
- Issue refunds, discounts, or financial commitments.

## 8. Risks and Considerations

- Customer contact details must be protected.
- Personally identifiable information (PII) should not be exposed in logs or AI prompts.
- Customer STOP requests must be respected in any future messaging workflow.
- External APIs may experience failures or rate limits.
- Duplicate write operations must be prevented through idempotency.
- Incorrect address or delivery-slot information may cause another failed attempt.
- Human review should be available for uncertain or sensitive cases.

## 9. Pilot Recommendation

Start with NDR analytics and recovery tracking. Validate the dashboard using shipment and NDR data. Then introduce external TMS integration and customer communication in a controlled pilot with appropriate privacy, safety, and operational checks.