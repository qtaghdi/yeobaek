import { withExampleReadiness } from "src/components/examples/example-readiness";
import { Input, Slider } from "src/components/ui/controls";
import { JuliyaText } from "@oddmash/juliya/react";
import { useState } from "react";
import "src/components/examples/example.scss";
import "./text-wrap-preview.scss";

const samples = [
  { rule: "word-break: normal", mode: "normal" },
  { rule: "word-break: keep-all", mode: "words" },
  { rule: "keep-all + text-wrap: balance", mode: "balance" },
];

const TextWrapPreviewContent = () => {
  const [width, setWidth] = useState(55);
  const [sample, setSample] = useState("작은 화면에서도 패키지 매니저 이름을 읽기 쉽게 표시합니다.");

  return (
    <div className="inline-example text-wrap-preview">
      <label className="text-wrap-preview__input">
        비교할 문장
        <Input value={sample} maxLength={160} onChange={event => setSample(event.currentTarget.value)} />
      </label>
      <label className="inline-example__check">
        카드 폭 {width}%
        <Slider
          aria-label="카드 폭"
          min={45}
          max={100}
          value={width}
          aria-valuetext={`${width}%`}
          onChange={(event) => setWidth(event.currentTarget.valueAsNumber)}
        />
      </label>
      {samples.map(({ rule, mode }) => (
        <figure className="text-wrap-preview__sample" key={mode}>
          <figcaption><code>{rule}</code></figcaption>
          <p lang="ko" className="text-wrap-preview__text" data-wrap-mode={mode} style={{ inlineSize: `${width}%` }}>
            {sample || "\u00a0"}
          </p>
        </figure>
      ))}
      <figure className="text-wrap-preview__sample">
        <figcaption><code>Juliya 0.7.0 (balanced)</code></figcaption>
        <JuliyaText as="p" locale="ko" strategy="balanced" breakLongWords
          className="text-wrap-preview__text" data-wrap-mode="juliya"
          style={{ inlineSize: `${width}%`, whiteSpace: "normal", textWrap: "wrap" }}>
          {sample || "\u00a0"}
        </JuliyaText>
      </figure>
    </div>
  );
};

export const TextWrapPreview = withExampleReadiness(TextWrapPreviewContent);
