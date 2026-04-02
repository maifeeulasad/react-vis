// Copyright (c) 2016 - 2017 Uber Technologies, Inc.
//
// Permission is hereby granted, free of charge, to any person obtaining a copy
// of this software and associated documentation files (the "Software"), to deal
// in the Software without restriction, including without limitation the rights
// to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
// copies of the Software, and to permit persons to whom the Software is
// furnished to do so, subject to the following conditions:
//
// The above copyright notice and this permission notice shall be included in
// all copies or substantial portions of the Software.
//
// THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
// IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
// FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
// AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
// LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
// OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
// THE SOFTWARE.

import React from 'react';
import type {HierarchyNode} from 'd3-hierarchy';

import XYPlot from 'plot/xy-plot';
import PolygonSeries from 'plot/series/polygon-series';
import MarkSeries from 'plot/series/mark-series';
import LabelSeries from 'plot/series/label-series';
import {getCombinedClassName} from 'utils/styling-utils';

const MARGIN_ADJUST = 1.2;

type TreemapNode = HierarchyNode<any>;

interface TreemapSVGProps {
  animation?: any;
  hideRootNode?: boolean;
  nodes: TreemapNode[];
  onLeafMouseOver?: (node: TreemapNode) => void;
  onLeafMouseOut?: (node: TreemapNode) => void;
  onLeafClick?: (node: TreemapNode) => void;
  scales: {color: ((node: TreemapNode) => any) | null; opacity?: ((node: TreemapNode) => any) | null};
  style?: React.CSSProperties | Record<string, unknown>;
  className?: string;
  height?: number;
  width?: number;
  mode?: string;
  [key: string]: any;
}

class TreemapSVG extends React.Component<TreemapSVGProps> {
  getCircularNodes() {
    const {
      animation,
      hideRootNode,
      nodes,
      onLeafMouseOver,
      onLeafMouseOut,
      onLeafClick,
      scales,
      style
    } = this.props;

    const {rows, minY, maxY, minX, maxX} = nodes.reduce(
      (
        acc: {
          rows: Array<{x: number; y: number; size: number; color: string}>;
          maxY: number;
          minY: number;
          maxX: number;
          minX: number;
        },
        node: TreemapNode,
        index: number
      ) => {
        if (!index && hideRootNode) {
          return acc;
        }
        const {x = 0, y = 0, r = 0} = node as any;
        return {
          maxY: Math.max(y + r, acc.maxY),
          minY: Math.min(y - r, acc.minY),
          maxX: Math.max(x + MARGIN_ADJUST * r, acc.maxX),
          minX: Math.min(x - MARGIN_ADJUST * r, acc.minX),
          rows: acc.rows.concat([
            {
              x,
              y,
              size: r,
              color: scales.color ? scales.color(node) : ''
            }
          ])
        };
      },
      {
        rows: [] as Array<{x: number; y: number; size: number; color: string}>,
        maxY: -Infinity,
        minY: Infinity,
        maxX: -Infinity,
        minX: Infinity
      }
    );
    return {
      updatedNodes: (
        <MarkSeries
          animation={animation}
          className="rv-treemap__leaf rv-treemap__leaf--circle"
          onSeriesMouseEnter={onLeafMouseOver}
          onSeriesMouseLeave={onLeafMouseOut}
          onSeriesClick={onLeafClick}
          data={rows}
          colorType="literal"
          getColor={(d: {color: string}) => d.color}
          sizeType="literal"
          getSize={(d: {size: number}) => d.size}
          style={style}
        />
      ),
      minY,
      maxY,
      minX,
      maxX
    };
  }

  getNonCircularNodes() {
    const {
      animation,
      hideRootNode,
      nodes,
      onLeafMouseOver,
      onLeafMouseOut,
      onLeafClick,
      scales,
      style
    } = this.props;
    const {color} = scales;
    return nodes.reduce(
      (
        acc: {
          updatedNodes: React.ReactNode[];
          maxY: number;
          minY: number;
          maxX: number;
          minX: number;
        },
        node: TreemapNode,
        index: number
      ) => {
        if (!index && hideRootNode) {
          return acc;
        }
        const {x0 = 0, x1 = 0, y1 = 0, y0 = 0} = node as any;
        const x = x0;
        const y = y0;
        const nodeHeight = y1 - y0;
        const nodeWidth = x1 - x0;

        acc.maxY = Math.max(y + nodeHeight, acc.maxY);
        acc.minY = Math.min(y, acc.minY);
        acc.maxX = Math.max(x + nodeWidth, acc.maxX);
        acc.minX = Math.min(x, acc.minX);

        const data = [
          {x, y},
          {x, y: y + nodeHeight},
          {x: x + nodeWidth, y: y + nodeHeight},
          {x: x + nodeWidth, y}
        ];

        acc.updatedNodes = acc.updatedNodes.concat([
          <PolygonSeries
            animation={animation}
            className="rv-treemap__leaf"
            key={index}
            color={color ? color(node) : ''}
            type="literal"
            onSeriesMouseEnter={onLeafMouseOver}
            onSeriesMouseLeave={onLeafMouseOut}
            onSeriesClick={onLeafClick}
            data={data}
            style={{
              ...style,
              ...(node as any).style
            }}
          />
        ]);
        return acc;
      },
      {
        updatedNodes: [] as React.ReactNode[],
        maxY: -Infinity,
        minY: Infinity,
        maxX: -Infinity,
        minX: Infinity
      }
    );
  }

  render() {
    const {className, height, mode, nodes, width} = this.props;
    const useCirclePacking = mode === 'circlePack';

    const {minY, maxY, minX, maxX, updatedNodes} = useCirclePacking
      ? this.getCircularNodes()
      : this.getNonCircularNodes();

    const labels = nodes.reduce((acc, node) => {
      if (!(node as any).data?.title) {
        return acc;
      }
      return acc.concat({
        ...(node as any).data,
        x: (node as any).x0 ?? (node as any).x,
        y: (node as any).y0 ?? (node as any).y,
        label: `${(node as any).data.title}`
      });
    }, [] as Array<{x: number; y: number; label: string; [key: string]: any}>);

    return (
      <XYPlot
        className={getCombinedClassName(
          'rv-treemap',
          useCirclePacking && 'rv-treemap-circle-paked',
          className
        )}
        width={width ?? 0}
        height={height ?? 0}
        yDomain={[maxY, minY]}
        xDomain={[minX, maxX]}
        colorType="literal"
        hasTreeStructure
        {...this.props}
      >
        {updatedNodes}
        <LabelSeries data={labels} />
        {/* eslint-disable react/jsx-props-no-spreading */}
        {/* props spread is OK here to pass rest to XYPlot */}
      </XYPlot>
    );
  }
}

(TreemapSVG as any).displayName = 'TreemapSVG';

export default TreemapSVG;
