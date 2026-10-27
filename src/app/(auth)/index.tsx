import { Redirect } from "expo-router";

/** Entrada do grupo: o guard de sessão redireciona para "(auth)" e daqui seguimos ao login. */
export default function AuthIndex() {
  return <Redirect href="/login" />;
}
