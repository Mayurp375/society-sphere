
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

type ToastResult = ReturnType<typeof createToast>;

type ToastFn = (props: Toast) => ToastResult;

interface ToastVariantFn {
  (props: Toast): ToastResult;
  (message: string): ToastResult;
}

interface ToastFunction extends ToastFn {
  success: ToastVariantFn;
  error: ToastVariantFn;
  info: ToastVariantFn;
  warning: ToastVariantFn;
}

function success(props: Toast): ToastResult;
function success(message: string): ToastResult;
function success(props: Toast | string): ToastResult {
  if (typeof props === "string") {
    return createToast({ description: props, variant: "default", type: "success" });
  }
  return createToast({ ...props, variant: "default", type: "success" });
}

function error(props: Toast): ToastResult;
function error(message: string): ToastResult;
function error(props: Toast | string): ToastResult {
  if (typeof props === "string") {
    return createToast({ description: props, variant: "destructive", type: "error" });
  }
  return createToast({ ...props, variant: "destructive", type: "error" });
}

function info(props: Toast): ToastResult;
function info(message: string): ToastResult;
function info(props: Toast | string): ToastResult {
  if (typeof props === "string") {
    return createToast({ description: props, variant: "default", type: "info" });
  }
  return createToast({ ...props, variant: "default", type: "info" });
}

function warning(props: Toast): ToastResult;
function warning(message: string): ToastResult;
function warning(props: Toast | string): ToastResult {
  if (typeof props === "string") {
    return createToast({ description: props, variant: "default", type: "warning" });
  }
  return createToast({ ...props, variant: "default", type: "warning" });
}

const baseToast: ToastFn = (props) => createToast(props);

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
