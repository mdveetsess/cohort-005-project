# Cadence

An online course platform where learners buy courses and can ask for their money back within a limited window.

## Language

**Refund Request**:
A learner's request, with a reason, to get their money back for a purchased course. A team member reviews it by hand and either approves or declines it. A purchase can have at most one, and a decline is final.
_Avoid_: Chargeback, reversal, cancellation, cancel my purchase

**Pending**:
The state of a **Refund Request** that has been submitted but not yet approved or declined. The learner's access to the course is **Suspended** while it is pending.
_Avoid_: Requested, open, waiting

**Suspended**:
A learner's course access is withheld while their **Refund Request** is **Pending**. It is restored if the request is declined and ends for good if it is approved.
_Avoid_: Revoked, locked

**Refund**:
The money returned to a learner once a **Refund Request** is approved, always the amount the learner actually paid. A declined **Refund Request** produces no **Refund**.
_Avoid_: Chargeback, reversal

**Refund Window**:
The period after a purchase during which a learner may submit a **Refund Request**. It only gates submission, not the decision.
_Avoid_: Cancellation period, grace period

**Refund Eligibility**:
Whether a learner may submit a **Refund Request**: the purchase is inside the **Refund Window** and the learner has not watched more than the allowed amount of the course. It is judged once, at submission.
_Avoid_: Cancellation eligibility
