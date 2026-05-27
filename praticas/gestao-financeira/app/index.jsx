import { Redirect } from "expo-router";
import { useContext } from "react";
import { MoneyContext } from "../contexts/GlobalState";

export default function Index() {
  const { user } = useContext(MoneyContext);
  return <Redirect href={user ? "/(tabs)" : "/login"} />;
}