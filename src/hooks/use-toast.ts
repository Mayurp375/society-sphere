
import * as React from "react";
import type {
  ToastActionElement, 
  ToastProps 
} from "@/components/ui/toast";

const TOAST_LIMIT = 20;
const TOAST_REMOVE_DELAY = 1000000;

type ToasterToast = ToastProps & {
  id: string;
  title?: React.ReactNode;
  description?: React.ReactNode;
  action?: ToastActionElement;
  type?: "default" | "success" | "error" | "info" | "warning";
};

const actionTypes = {
  ADD_TOAST: "ADD_TOAST",
  UPDATE_TOAST: "UPDATE_TOAST",
  DISMISS_TOAST: "DISMISS_TOAST",
  REMOVE_TOAST: "REMOVE_TOAST",
} as const;

type ActionType = typeof actionTypes;

type Action =
  | {
      type: ActionType["ADD_TOAST"];
      toast: ToasterToast;
    }
  | {
      type: ActionType["UPDATE_TOAST"];
      toast: Partial<ToasterToast>;
    }
  | {
      type: ActionType["DISMISS_TOAST"];
      toastId?: string;
    }
  | {
      type: ActionType["REMOVE_TOAST"];
      toastId?: string;
    };

interface State {
  toasts: ToasterToast[];
}

const toastTimeouts = new Map<string, ReturnType<typeof setTimeout>>();

const addToRemoveQueue = (toastId: string) => {
  if (toastTimeouts.has(toastId)) {
    return;
  }

  const timeout = setTimeout(() => {
    toastTimeouts.delete(toastId);
    dispatch({
      type: actionTypes.REMOVE_TOAST,
      toastId: toastId,
    });
  }, TOAST_REMOVE_DELAY);

  toastTimeouts.set(toastId, timeout);
};

export const reducer = (state: State, action: Action): State => {
  switch (action.type) {
    case actionTypes.ADD_TOAST:
      return {
        ...state,
        toasts: [action.toast, ...state.toasts].slice(0, TOAST_LIMIT),
      };

    case actionTypes.UPDATE_TOAST:
      return {
        ...state,
        toasts: state.toasts.map((t) =>
          t.id === action.toast.id ? { ...t, ...action.toast } : t
        ),
      };

    case actionTypes.DISMISS_TOAST: {
      const { toastId } = action;

      // ! Side effects ! - This could be extracted into a dismissToast() action
      if (toastId) {
        addToRemoveQueue(toastId);
      } else {
        state.toasts.forEach((toast) => {
          addToRemoveQueue(toast.id);
        });
      }

      return {
        ...state,
        toasts: state.toasts.map((t) =>
          t.id === toastId || toastId === undefined
            ? {
                ...t,
                open: false,
              }
            : t
        ),
      };
    }

    case actionTypes.REMOVE_TOAST:
      if (action.toastId === undefined) {
        return {
          ...state,
          toasts: [],
        };
      }
      return {
        ...state,
        toasts: state.toasts.filter((t) => t.id !== action.toastId),
      };
  }
};

const listeners: Array<(state: State) => void> = [];

let memoryState: State = { toasts: [] };

function dispatch(action: Action) {
  memoryState = reducer(memoryState, action);
  listeners.forEach((listener) => {
    listener(memoryState);
  });
}

export type Toast = Omit<ToasterToast, "id">;

function createToast(props: Toast) {
  const id = crypto.randomUUID();

  const update = (props: ToasterToast) =>
    dispatch({
      type: actionTypes.UPDATE_TOAST,
      toast: { ...props, id },
    });

  const dismiss = () => dispatch({ type: actionTypes.DISMISS_TOAST, toastId: id });

  dispatch({
    type: actionTypes.ADD_TOAST,
    toast: {
      ...props,
      id,
      open: true,
      onOpenChange: (open) => {
        if (!open) dismiss();
      },
    },
  });

  return {
    id: id,
    dismiss,
    update,
  };
}

// Define return type for createToast to use in other type definitions
type ToastResult = ReturnType<typeof createToast>;

// Define proper function overloads for toast variant functions
interface ToastSuccessFunction {
  (props: Toast): ToastResult;
  (message: string): ToastResult;
}

interface ToastErrorFunction {
  (props: Toast): ToastResult;
  (message: string): ToastResult;
}

interface ToastInfoFunction {
  (props: Toast): ToastResult;
  (message: string): ToastResult;
}

interface ToastWarningFunction {
  (props: Toast): ToastResult;
  (message: string): ToastResult;
}

// Define the main toast function interface
interface ToastFunction {
  (props: Toast): ToastResult;
  success: ToastSuccessFunction;
  error: ToastErrorFunction;
  info: ToastInfoFunction;
  warning: ToastWarningFunction;
}

// Implement the toast variant functions with proper typing
function success(props: Toast | string): ToastResult {
  if (typeof props === "string") {
    return createToast({ description: props, variant: "default", type: "success" });
  }
  return createToast({ ...props, variant: "default", type: "success" });
}

function error(props: Toast | string): ToastResult {
  if (typeof props === "string") {
    return createToast({ description: props, variant: "destructive", type: "error" });
  }
  return createToast({ ...props, variant: "destructive", type: "error" });
}

function info(props: Toast | string): ToastResult {
  if (typeof props === "string") {
    return createToast({ description: props, variant: "default", type: "info" });
  }
  return createToast({ ...props, variant: "default", type: "info" });
}

function warning(props: Toast | string): ToastResult {
  if (typeof props === "string") {
    return createToast({ description: props, variant: "default", type: "warning" });
  }
  return createToast({ ...props, variant: "default", type: "warning" });
}

// Create the base toast function
const baseToast = (props: Toast): ToastResult => createToast(props);

// Combine all toast functions together
const toast = Object.assign(baseToast, { success, error, info, warning }) as ToastFunction;

function useToast() {
  const [state, setState] = React.useState<State>(memoryState);

  React.useEffect(() => {
    listeners.push(setState);
    return () => {
      const index = listeners.indexOf(setState);
      if (index > -1) {
        listeners.splice(index, 1);
      }
    };
  }, [state]);

  return {
    ...state,
    toast,
    dismiss: (toastId?: string) => dispatch({ type: actionTypes.DISMISS_TOAST, toastId }),
  };
}

export { useToast, toast };
