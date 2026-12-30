"use client";

import * as React from "react";

type AddHandlerRef = React.RefObject<(() => void) | null>;

export const AddActionContext = React.createContext<AddHandlerRef | null>(null);

/** Lets the current page decide what the shell's "+" button does. */
export function useAddAction(handler: () => void) {
  const ref = React.useContext(AddActionContext);
  React.useEffect(() => {
    if (!ref) return;
    ref.current = handler;
    return () => {
      ref.current = null;
    };
  });
}
