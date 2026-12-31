import { Avatar } from "@astryxdesign/core/Avatar";
import { Badge } from "@astryxdesign/core/Badge";
import { Banner } from "@astryxdesign/core/Banner";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { CheckboxInput } from "@astryxdesign/core/CheckboxInput";
import { Divider } from "@astryxdesign/core/Divider";
import { Grid } from "@astryxdesign/core/Grid";
import { Heading } from "@astryxdesign/core/Heading";
import { HStack } from "@astryxdesign/core/HStack";
import { ProgressBar } from "@astryxdesign/core/ProgressBar";
import { Switch } from "@astryxdesign/core/Switch";
import { Text } from "@astryxdesign/core/Text";
import { TextArea } from "@astryxdesign/core/TextArea";
import { TextInput } from "@astryxdesign/core/TextInput";
import { VStack } from "@astryxdesign/core/VStack";
import { useEffect, useState, type ReactNode } from "react";
import { resolveLocalizedText } from "../lib/i18n.ts";
import type {
  Align,
  LayoutNode,
  LayoutSpec,
  Locale,
  LocalizedText,
  Spacing,
} from "../lib/types.ts";

type ControlState = Record<string, string | boolean>;

type RendererProps = {
  spec: LayoutSpec;
  locale: Locale;
  resetKey: string;
  previewWidth: number;
  onAction: (label: string) => void;
};

function asLocalized(value: unknown): LocalizedText {
  if (typeof value === "string") return value;
  if (value && typeof value === "object" && "en" in value) {
    return value as LocalizedText;
  }
  return "";
}

function asSpacing(value: unknown, fallback: Spacing): Spacing {
  return typeof value === "number" ? (value as Spacing) : fallback;
}

function asAlign(value: unknown): Align | undefined {
  if (value === "start" || value === "center" || value === "end" || value === "stretch") {
    return value;
  }
  return undefined;
}

function initialControls(node: LayoutNode, into: ControlState): void {
  if (node.component === "TextInput" || node.component === "TextArea") {
    into[node.id] = typeof node.props.defaultValue === "string" ? node.props.defaultValue : "";
  }
  if (node.component === "Switch" || node.component === "CheckboxInput") {
    into[node.id] = typeof node.props.defaultValue === "boolean" ? node.props.defaultValue : false;
  }
  for (const child of node.children ?? []) initialControls(child, into);
}

function renderNode(
  node: LayoutNode,
  locale: Locale,
  controls: ControlState,
  setControl: (id: string, value: string | boolean) => void,
  previewWidth: number,
  onAction: (label: string) => void,
): ReactNode {
  const children = (node.children ?? []).map((child) =>
    renderNode(child, locale, controls, setControl, previewWidth, onAction),
  );

  switch (node.component) {
    case "VStack":
      return (
        <VStack
          key={node.id}
          gap={asSpacing(node.props.gap, 3)}
          padding={node.props.padding === undefined ? undefined : asSpacing(node.props.padding, 0)}
          align={asAlign(node.props.align)}
        >
          {children}
        </VStack>
      );
    case "HStack":
      return (
        <HStack
          key={node.id}
          gap={asSpacing(node.props.gap, 3)}
          padding={node.props.padding === undefined ? undefined : asSpacing(node.props.padding, 0)}
          align={asAlign(node.props.align)}
          wrap="wrap"
        >
          {children}
        </HStack>
      );
    case "Grid": {
      const requested =
        typeof node.props.columns === "number" && node.props.columns >= 1 && node.props.columns <= 4
          ? node.props.columns
          : 2;
      const columns =
        previewWidth > 0 && previewWidth < 640
          ? { minWidth: 200, max: requested }
          : requested;
      return (
        <Grid key={node.id} columns={columns} gap={asSpacing(node.props.gap, 3)}>
          {children}
        </Grid>
      );
    }
    case "Card": {
      const variant = node.props.variant;
      const cardVariant =
        variant === "transparent" ||
        variant === "muted" ||
        variant === "blue" ||
        variant === "green" ||
        variant === "purple"
          ? variant
          : "default";
      return (
        <Card
          key={node.id}
          padding={asSpacing(node.props.padding, 4)}
          variant={cardVariant}
        >
          {children}
        </Card>
      );
    }
    case "Heading": {
      const level = node.props.level;
      const headingLevel = level === 1 || level === 3 || level === 4 ? level : 2;
      return (
        <Heading key={node.id} level={headingLevel}>
          {resolveLocalizedText(asLocalized(node.props.text), locale)}
        </Heading>
      );
    }
    case "Text": {
      const type = node.props.type;
      const textType =
        type === "large" || type === "label" || type === "supporting" || type === "code"
          ? type
          : "body";
      return (
        <Text key={node.id} type={textType} display="block">
          {resolveLocalizedText(asLocalized(node.props.text), locale)}
        </Text>
      );
    }
    case "Button": {
      const label = resolveLocalizedText(asLocalized(node.props.label), locale);
      const variant = node.props.variant;
      const buttonVariant =
        variant === "primary" || variant === "ghost" || variant === "destructive"
          ? variant
          : "secondary";
      return (
        <Button
          key={node.id}
          label={label}
          variant={buttonVariant}
          onClick={() => onAction(label)}
        />
      );
    }
    case "TextInput": {
      const value = typeof controls[node.id] === "string" ? (controls[node.id] as string) : "";
      return (
        <TextInput
          key={node.id}
          label={resolveLocalizedText(asLocalized(node.props.label), locale)}
          value={value}
          onChange={(next) => setControl(node.id, next)}
        />
      );
    }
    case "TextArea": {
      const value = typeof controls[node.id] === "string" ? (controls[node.id] as string) : "";
      return (
        <TextArea
          key={node.id}
          label={resolveLocalizedText(asLocalized(node.props.label), locale)}
          value={value}
          onChange={(next) => setControl(node.id, next)}
        />
      );
    }
    case "Switch": {
      const value = controls[node.id] === true;
      return (
        <Switch
          key={node.id}
          label={resolveLocalizedText(asLocalized(node.props.label), locale)}
          value={value}
          onChange={(next) => setControl(node.id, next)}
        />
      );
    }
    case "CheckboxInput": {
      const value = controls[node.id] === true;
      return (
        <CheckboxInput
          key={node.id}
          label={resolveLocalizedText(asLocalized(node.props.label), locale)}
          value={value}
          onChange={(next) => setControl(node.id, next)}
        />
      );
    }
    case "Badge": {
      const variant = node.props.variant;
      const badgeVariant =
        variant === "info" || variant === "success" || variant === "warning" || variant === "error"
          ? variant
          : "neutral";
      return (
        <Badge
          key={node.id}
          label={resolveLocalizedText(asLocalized(node.props.label), locale)}
          variant={badgeVariant}
        />
      );
    }
    case "Banner": {
      const status = node.props.status;
      const bannerStatus =
        status === "warning" || status === "error" || status === "success" ? status : "info";
      return (
        <Banner
          key={node.id}
          status={bannerStatus}
          title={resolveLocalizedText(asLocalized(node.props.title), locale)}
          description={
            node.props.description === undefined
              ? undefined
              : resolveLocalizedText(asLocalized(node.props.description), locale)
          }
          collapsible={false}
        />
      );
    }
    case "ProgressBar": {
      const value = typeof node.props.value === "number" ? node.props.value : 0;
      return (
        <ProgressBar
          key={node.id}
          label={resolveLocalizedText(asLocalized(node.props.label), locale)}
          value={value}
          hasValueLabel
        />
      );
    }
    case "Avatar":
      return (
        <Avatar
          key={node.id}
          name={typeof node.props.name === "string" ? node.props.name : "Demo"}
        />
      );
    case "Divider":
      return <Divider key={node.id} />;
    default: {
      const exhaustive: never = node.component;
      return exhaustive;
    }
  }
}

export function Renderer({
  spec,
  locale,
  resetKey,
  previewWidth,
  onAction,
}: RendererProps) {
  const [controls, setControls] = useState<ControlState>(() => {
    const state: ControlState = {};
    initialControls(spec.root, state);
    return state;
  });

  useEffect(() => {
    const state: ControlState = {};
    initialControls(spec.root, state);
    setControls(state);
  }, [resetKey]);

  useEffect(() => {
    setControls((current) => {
      const defaults: ControlState = {};
      initialControls(spec.root, defaults);
      const next: ControlState = {};
      for (const [id, value] of Object.entries(defaults)) {
        next[id] = id in current ? current[id]! : value;
      }
      return next;
    });
  }, [spec.root]);

  return (
    <div data-testid="rendered-spec">
      {renderNode(
        spec.root,
        locale,
        controls,
        (id, value) => setControls((current) => ({ ...current, [id]: value })),
        previewWidth,
        onAction,
      )}
    </div>
  );
}
