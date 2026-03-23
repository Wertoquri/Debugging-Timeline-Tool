import React, { useState } from "react";

interface JSONViewerProps {
  data: unknown;
  collapsed?: boolean;
  maxDepth?: number;
}

export const JSONViewer: React.FC<JSONViewerProps> = ({
  data,
  collapsed = false,
  maxDepth = 5,
}) => {
  const [expanded, setExpanded] = useState(!collapsed);

  return (
    <div className="json-viewer">
      <JSONValue value={data} depth={0} maxDepth={maxDepth} />
    </div>
  );
};

interface JSONValueProps {
  value: unknown;
  depth: number;
  maxDepth: number;
}

const JSONValue: React.FC<JSONValueProps> = ({ value, depth, maxDepth }) => {
  const [expanded, setExpanded] = useState(true);

  if (value === null) {
    return <span className="json-null">null</span>;
  }

  if (value === undefined) {
    return <span className="json-undefined">undefined</span>;
  }

  if (typeof value === "boolean") {
    return <span className="json-boolean">{value.toString()}</span>;
  }

  if (typeof value === "number") {
    return <span className="json-number">{value}</span>;
  }

  if (typeof value === "string") {
    return <span className="json-string">"{value}"</span>;
  }

  if (Array.isArray(value)) {
    if (value.length === 0) {
      return <span className="json-bracket">[]</span>;
    }

    const toggleExpand = () => setExpanded(!expanded);

    return (
      <span className="json-array">
        <span className="json-toggle" onClick={toggleExpand}>
          {expanded ? "▼" : "▶"}
        </span>
        <span className="json-bracket">[</span>
        {expanded ? (
          <div className="json-content">
            {value.map((item, index) => (
              <div key={index} className="json-item">
                <span className="json-index">{index}: </span>
                <JSONValue value={item} depth={depth + 1} maxDepth={maxDepth} />
                {index < value.length - 1 && (
                  <span className="json-comma">,</span>
                )}
              </div>
            ))}
          </div>
        ) : (
          <span className="json-ellipsis" onClick={toggleExpand}>
            ...
          </span>
        )}
        {expanded && <span className="json-bracket">]</span>}
      </span>
    );
  }

  if (typeof value === "object") {
    const keys = Object.keys(value);
    if (keys.length === 0) {
      return <span className="json-bracket">{"{}"}</span>;
    }

    const toggleExpand = () => setExpanded(!expanded);

    return (
      <span className="json-object">
        <span className="json-toggle" onClick={toggleExpand}>
          {expanded ? "▼" : "▶"}
        </span>
        <span className="json-bracket">{"{"}</span>
        {expanded ? (
          <div className="json-content">
            {keys.map((key, index) => (
              <div key={key} className="json-item">
                <span className="json-key">"{key}"</span>
                <span className="json-colon">: </span>
                <JSONValue
                  value={(value as Record<string, unknown>)[key]}
                  depth={depth + 1}
                  maxDepth={maxDepth}
                />
                {index < keys.length - 1 && (
                  <span className="json-comma">,</span>
                )}
              </div>
            ))}
          </div>
        ) : (
          <span className="json-ellipsis" onClick={toggleExpand}>
            ...
          </span>
        )}
        {expanded && <span className="json-bracket">{"}"}</span>}
      </span>
    );
  }

  return <span>{String(value)}</span>;
};

export default JSONViewer;
