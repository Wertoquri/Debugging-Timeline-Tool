import React, { useMemo } from "react";

interface DiffViewerProps {
  oldValue: unknown;
  newValue: unknown;
}

type DiffType = "unchanged" | "added" | "removed" | "modified";

interface DiffEntry {
  key: string;
  type: DiffType;
  oldValue?: unknown;
  newValue?: unknown;
}

export const DiffViewer: React.FC<DiffViewerProps> = ({
  oldValue,
  newValue,
}) => {
  const diffs = useMemo(() => {
    return computeDiffs(oldValue, newValue);
  }, [oldValue, newValue]);

  if (diffs.length === 0) {
    return (
      <div className="diff-viewer">
        <div className="diff-empty">No changes detected</div>
      </div>
    );
  }

  return (
    <div className="diff-viewer">
      <div className="diff-header">
        <span className="diff-legend unchanged">Unchanged</span>
        <span className="diff-legend added">Added</span>
        <span className="diff-legend removed">Removed</span>
        <span className="diff-legend modified">Modified</span>
      </div>

      <div className="diff-content">
        {diffs.map((diff, index) => (
          <DiffRow key={index} diff={diff} />
        ))}
      </div>
    </div>
  );
};

interface DiffRowProps {
  diff: DiffEntry;
}

const DiffRow: React.FC<DiffRowProps> = ({ diff }) => {
  const renderValue = (value: unknown) => {
    if (typeof value === "object" && value !== null) {
      return JSON.stringify(value, null, 2);
    }
    return String(value);
  };

  return (
    <div className={`diff-row ${diff.type}`}>
      <div className="diff-key">
        <span className="diff-icon">
          {diff.type === "added" && "+"}
          {diff.type === "removed" && "-"}
          {diff.type === "modified" && "±"}
          {diff.type === "unchanged" && " "}
        </span>
        <span className="diff-path">{diff.key}</span>
      </div>

      {diff.type === "modified" && (
        <>
          <div className="diff-value old">
            <span className="diff-label">Old:</span>
            <pre>{renderValue(diff.oldValue)}</pre>
          </div>
          <div className="diff-value new">
            <span className="diff-label">New:</span>
            <pre>{renderValue(diff.newValue)}</pre>
          </div>
        </>
      )}

      {diff.type === "added" && (
        <div className="diff-value new">
          <pre>{renderValue(diff.newValue)}</pre>
        </div>
      )}

      {diff.type === "removed" && (
        <div className="diff-value old">
          <pre>{renderValue(diff.oldValue)}</pre>
        </div>
      )}

      {diff.type === "unchanged" && (
        <div className="diff-value">
          <pre>{renderValue(diff.newValue)}</pre>
        </div>
      )}
    </div>
  );
};

function computeDiffs(oldValue: unknown, newValue: unknown): DiffEntry[] {
  const diffs: DiffEntry[] = [];

  // Both are objects
  if (
    typeof oldValue === "object" &&
    oldValue !== null &&
    typeof newValue === "object" &&
    newValue !== null &&
    !Array.isArray(oldValue) &&
    !Array.isArray(newValue)
  ) {
    const oldKeys = new Set(Object.keys(oldValue as object));
    const newKeys = new Set(Object.keys(newValue as object));
    const allKeys = new Set([...oldKeys, ...newKeys]);

    for (const key of allKeys) {
      const oldVal = (oldValue as Record<string, unknown>)[key];
      const newVal = (newValue as Record<string, unknown>)[key];

      if (!oldKeys.has(key)) {
        diffs.push({ key, type: "added", newValue: newVal });
      } else if (!newKeys.has(key)) {
        diffs.push({ key, type: "removed", oldValue: oldVal });
      } else if (JSON.stringify(oldVal) !== JSON.stringify(newVal)) {
        diffs.push({
          key,
          type: "modified",
          oldValue: oldVal,
          newValue: newVal,
        });
      } else {
        diffs.push({ key, type: "unchanged", newValue: newVal });
      }
    }
  }
  // Arrays
  else if (Array.isArray(oldValue) && Array.isArray(newValue)) {
    const maxLength = Math.max(oldValue.length, newValue.length);

    for (let i = 0; i < maxLength; i++) {
      const key = `[${i}]`;
      const oldVal = oldValue[i];
      const newVal = newValue[i];

      if (i >= oldValue.length) {
        diffs.push({ key, type: "added", newValue: newVal });
      } else if (i >= newValue.length) {
        diffs.push({ key, type: "removed", oldValue: oldVal });
      } else if (JSON.stringify(oldVal) !== JSON.stringify(newVal)) {
        diffs.push({
          key,
          type: "modified",
          oldValue: oldVal,
          newValue: newVal,
        });
      } else {
        diffs.push({ key, type: "unchanged", newValue: newVal });
      }
    }
  }
  // Primitives or type change
  else {
    if (JSON.stringify(oldValue) !== JSON.stringify(newValue)) {
      diffs.push({
        key: "value",
        type: "modified",
        oldValue,
        newValue,
      });
    } else {
      diffs.push({ key: "value", type: "unchanged", newValue });
    }
  }

  return diffs;
}

export default DiffViewer;
