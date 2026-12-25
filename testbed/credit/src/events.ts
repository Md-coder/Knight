// This service keeps its own copy of the message types, as a separate team would.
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
