"use client";

import { BarChart3 } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  LabelList,
  XAxis,
  YAxis,
} from "recharts";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  type ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";

export interface CategoryDistributionItem {
  label: string;
  count: number;
}

interface CategoryDistributionChartProps {
  title: string;
  description: string;
  items: CategoryDistributionItem[];
  seriesLabel?: string;
  icon?: React.ReactNode;
  emptyTitle?: string;
  emptyDescription?: string;
  footer?: React.ReactNode;
}

export function CategoryDistributionChart({
  title,
  description,
  items,
  seriesLabel = "Count",
  icon,
  emptyTitle = "No data available yet",
  emptyDescription = "Counts will appear once records exist.",
  footer,
}: CategoryDistributionChartProps) {
  const hasActivity = items.some((item) => item.count > 0);
  const chartConfig = {
    count: {
      label: seriesLabel,
      color: "var(--primary)",
    },
  } satisfies ChartConfig;

  return (
    <Card className="min-w-0">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          {icon ?? <BarChart3 className="size-4 text-muted-foreground" />}
          <span>{title}</span>
        </CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>

      <CardContent className="min-w-0">
        {!hasActivity ? (
          <div className="flex h-[240px] flex-col items-center justify-center rounded-lg border border-dashed border-border bg-muted/30 p-6 text-center">
            <BarChart3 className="mb-2 size-8 text-muted-foreground" />
            <p className="text-sm font-medium text-foreground">{emptyTitle}</p>
            <p className="mt-1 max-w-xs text-xs text-muted-foreground">
              {emptyDescription}
            </p>
          </div>
        ) : (
          <ChartContainer
            config={chartConfig}
            className="aspect-auto h-[240px] w-full"
          >
            <BarChart
              accessibilityLayer
              data={items}
              layout="vertical"
              margin={{ top: 4, right: 28, left: 4, bottom: 4 }}
            >
              <CartesianGrid horizontal={false} />
              <YAxis
                dataKey="label"
                type="category"
                tickLine={false}
                axisLine={false}
                width={88}
              />
              <XAxis
                dataKey="count"
                type="number"
                allowDecimals={false}
                hide
              />
              <ChartTooltip
                cursor={false}
                content={<ChartTooltipContent hideLabel />}
              />
              <Bar
                dataKey="count"
                fill="var(--color-count)"
                radius={6}
                barSize={26}
              >
                <LabelList
                  dataKey="count"
                  position="right"
                  offset={8}
                  className="fill-foreground text-xs font-medium"
                />
              </Bar>
            </BarChart>
          </ChartContainer>
        )}
      </CardContent>

      {footer && (
        <CardFooter className="flex flex-wrap items-center justify-between gap-2 border-t pt-4 text-xs text-muted-foreground">
          {footer}
        </CardFooter>
      )}
    </Card>
  );
}
