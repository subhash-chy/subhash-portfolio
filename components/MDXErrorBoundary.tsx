import { Component, type ErrorInfo, type ReactNode } from "react";

interface MDXErrorBoundaryProps {
  children: ReactNode;
}

interface MDXErrorBoundaryState {
  hasError: boolean;
}

/**
 * Runtime safety net for CMS-authored MDX. The recma plugin in the blog's
 * `getStaticProps` handles undeclared components at compile time; this boundary
 * catches anything that still throws while rendering the compiled MDX, so the
 * surrounding article stays visible instead of failing the whole page.
 */
export default class MDXErrorBoundary extends Component<
  MDXErrorBoundaryProps,
  MDXErrorBoundaryState
> {
  override state: MDXErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): MDXErrorBoundaryState {
    return { hasError: true };
  }

  override componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error(
      "[blog] Could not render MDX section:",
      error,
      info.componentStack
    );
  }

  override render(): ReactNode {
    if (this.state.hasError) {
      return (
        <p className="card my-6 p-6 text-muted" role="alert">
          This section of the post could not be rendered.
        </p>
      );
    }

    return this.props.children;
  }
}
