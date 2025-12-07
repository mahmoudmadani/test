// A custom error class for Firestore permission errors.
// This allows us to throw and catch errors with specific context about the
// Firestore operation that failed, which is invaluable for debugging security rules.

export type SecurityRuleContext = {
  path: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete' | 'write';
  // It's useful to know what data the client *attempted* to write.
  requestResourceData?: any;
};

export class FirestorePermissionError extends Error {
  public readonly context: SecurityRuleContext;
  public readonly cause?: Error;

  constructor(context: SecurityRuleContext, cause?: Error) {
    const message = `FirestoreError: Missing or insufficient permissions: The following request was denied by Firestore Security Rules: ${JSON.stringify(
      context,
      null,
      2
    )}`;
    super(message);
    this.name = 'FirestorePermissionError';
    this.context = context;
    this.cause = cause;

    // This is to make the error object serializable for the Next.js error overlay
    Object.setPrototypeOf(this, new.target.prototype);
  }
}
