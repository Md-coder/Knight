/**
 * Coordinator to debit service. Topic: debit-requested.
 * Refunds use the same topic, so a refund can never overtake its debit.
 */
export type DebitRequested = {
  action: "debit" | "refund";
  transferId: string;
  senderAccountId: string;
  amount: number;
  /** Take the money before this time, or not at all. A refund has no deadline. */
  deadline: string | null;
};

/** Debit service to coordinator. Topic: debit-replied. */
export type DebitReplied = {
  transferId: string;
  senderAccountId: string;
  outcome: "debited" | "refunded" | "nothing_taken" | "insufficient_funds" | "unknown_account";
};

/** Coordinator to credit service. Topic: credit-requested. */
export type CreditRequested = {
  transferId: string;
  receiverAccountId: string;
  amount: number;
};

/** Credit service to coordinator. Topic: credit-replied. */
export type CreditReplied = {
  transferId: string;
  receiverAccountId: string;
  outcome: "credited" | "unknown_account";
};
