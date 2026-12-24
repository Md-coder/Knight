// This service keeps its own copy of the message types, as a separate team would.
/** Coordinator to debit service. Topic: debit-requested. */
export type DebitRequested = {
  transferId: string;
  senderAccountId: string;
  amount: number;
};

/** Debit service to coordinator. Topic: debit-replied. */
export type DebitReplied = {
  transferId: string;
  senderAccountId: string;
  outcome: "debited" | "insufficient_funds" | "unknown_account";
};
