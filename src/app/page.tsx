import { BootScreen } from "@/components/BootScreen";
import { CustomCursor } from "@/components/CustomCursor";
import { VetoApp } from "@/components/VetoApp";

export default function HomePage() {
  return (
    <>
      <BootScreen />
      <CustomCursor />
      <VetoApp />
    </>
  );
}
