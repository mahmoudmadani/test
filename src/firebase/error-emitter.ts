import { EventEmitter } from 'events';
import type { FirestorePermissionError } from './errors';

type AppEvents = {
  'permission-error': (error: FirestorePermissionError) => void;
};

// A simple event emitter to allow different parts of the app to communicate
// without being directly coupled. In this case, it allows Firestore data fetching
// logic to report a permission error to a UI component that can display it.
class AppEventEmitter extends EventEmitter {
  emit<E extends keyof AppEvents>(event: E, ...args: Parameters<AppEvents[E]>) {
    return super.emit(event, ...args);
  }

  on<E extends keyof AppEvents>(event: E, listener: AppEvents[E]) {
    return super.on(event, listener);
  }

  off<E extends keyof AppEvents>(event: E, listener: AppEvents[E]) {
    return super.off(event, listener);
  }
}

export const errorEmitter = new AppEventEmitter();
