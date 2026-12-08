# One refund request per purchase, and a decline is final

A purchase can have at most one **Refund Request**. If a team member declines it, the learner cannot ask again for that purchase, and their course access is restored for good. This is enforced by a unique constraint on the purchase in the refund requests table, not only in the route code.

## Considered Options

- **Allow a new request after a decline.** Rejected: it turns a manual review into an appeal loop, and each retry costs a team member another hand review. The learner already gave their reason once.
