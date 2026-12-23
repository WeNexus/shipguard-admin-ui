import React, { useState } from "react";
import SwitchWithLoading from "./switch-with-loading";

interface SwitchWithLoadingProps {
  setSwitchOn?: React.Dispatch<React.SetStateAction<boolean>>;
  handleSwitch?: () => void;
  switchOn: boolean;
}
const SwitchButton = ({
  switchOn,
  setSwitchOn = () => {},
  handleSwitch = () => {},
}: SwitchWithLoadingProps) => {
  const [isLoading, setIsLoading] = useState(false);
  const handleToggle = async () => {
    setIsLoading(true);
    // Simulate API call or processing
    await new Promise((resolve) => setTimeout(resolve, 1000));
    setIsLoading(false);
    setSwitchOn((p) => !p);
    handleSwitch();
  };
  return (
    <SwitchWithLoading
      switchOn={switchOn}
      handleSwitch={handleToggle}
      isLoading={isLoading}
    />
  );
};

export default SwitchButton;
