import React, { createContext, ReactNode, useContext, useState } from "react";
import { CreateDraft } from "@/components/typings/tournament";
import { demoDraft } from "@/constants/tournamentSample";

// What's been typed in the create steps, kept while moving between them.
type Value = {
  draft: CreateDraft;
  set: (change: Partial<CreateDraft>) => void;
};
const Context = createContext<Value | null>(null);

export function CreateDraftProvider({ children }: { children: ReactNode }) {
  const [draft, setDraft] = useState(demoDraft);
  return (
    <Context.Provider
      value={{ draft, set: (x) => setDraft((d) => ({ ...d, ...x })) }}
    >
      {children}
    </Context.Provider>
  );
}

export const useCreateDraft = () => {
  const value = useContext(Context);
  if (!value) throw new Error("useCreateDraft needs CreateDraftProvider");
  return value;
};
