import { Component, type ReactNode } from "react";
import { ErrorState } from "./ErrorState";
/** Local dialogs retain their close action when a secondary read fails. */
export class ErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  override state: { error: Error | null } = { error: null };
  static getDerivedStateFromError(error: Error) { return { error }; }
  override render() { return this.state.error ? <ErrorState message={this.state.error.message} /> : this.props.children; }
}
