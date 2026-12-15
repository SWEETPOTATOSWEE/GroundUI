"use client";

import {Switch, SwitchGroup} from "@groundui/react";

export function SwitchSizeShowcase() {
  return (
    <SwitchGroup orientation="horizontal">
      {(["sm", "md", "lg"] as const).map((size) => (
        <Switch key={size} size={size} defaultSelected>
          <Switch.Content>
            <Switch.Control><Switch.Thumb /></Switch.Control>
            {size}
          </Switch.Content>
        </Switch>
      ))}
    </SwitchGroup>
  );
}
