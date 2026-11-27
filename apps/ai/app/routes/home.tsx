import { useState } from "react";
import type { MetaFunction } from "react-router";
import Bruh from "@/components/bruh";
import Chat from "@/components/chat";
import CommandBar from "@/components/command-bar";
import Settings from "@/components/settings";
import ShortcutLegend from "@/components/shortcut-legend";
import { useInitialScreenLoad } from "@/lib/hooks/use-initial-screen-load";

export const meta: MetaFunction = () => {
  return [{ title: "Bruhs" }, { name: "description", content: "Bruhs" }];
};

export default function Index() {
  const { visible } = useInitialScreenLoad();
  // The page enters by the theme's fade, which needs no script. Once it has been seen, not visible means it is
  // leaving for another site, and it fades out.
  const [seen, setSeen] = useState(false);
  if (visible && !seen) setSeen(true);

  return (
    <div className="h-full">
      <Bruh />
      <div
        data-leaving={seen && !visible ? "" : undefined}
        className="animate-fade-in duration-bloom data-leaving:animate-fade-out h-full"
      >
        <div className="z-sticky fixed top-4 right-4 grid auto-cols-max grid-flow-col items-start gap-x-2">
          <CommandBar />
          <ShortcutLegend />
          <Settings />
        </div>
        <Chat />
        <div className="hidden md:block" />
      </div>
    </div>
  );
}
