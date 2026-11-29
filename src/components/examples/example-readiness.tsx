import { createContext, useContext, useEffect, useState, type ComponentType } from "react";
import "./example-readiness.scss";

const readinessContext = createContext(true);

export const useExampleReadiness = () => useContext(readinessContext);

export const withExampleReadiness = (Example: ComponentType) => {
  const ExampleWithReadiness = () => {
    const [ready, setReady] = useState(false);
    useEffect(() => { setReady(true); }, []);

    return (
      <readinessContext.Provider value={ready}>
        <fieldset className="example-readiness" aria-label="실습 조작" disabled={!ready}>
          {!ready && <span className="example-readiness__status" role="status">예제를 준비하는 중입니다.</span>}
          <Example />
        </fieldset>
      </readinessContext.Provider>
    );
  };

  return ExampleWithReadiness;
};
