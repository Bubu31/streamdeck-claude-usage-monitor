import streamDeck from "@elgato/streamdeck";
import { UsageMonitorAction } from "./actions/usage-monitor";

// Register actions
streamDeck.actions.registerAction(new UsageMonitorAction());

// Connect to Stream Deck
streamDeck.connect();
