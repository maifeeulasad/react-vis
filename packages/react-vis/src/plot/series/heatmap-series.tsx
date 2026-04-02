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
import type {AnimationStyle} from 'animation';

import Animation from 'animation';
import {ANIMATED_SERIES_PROPS} from 'utils/series-utils';
import {getCombinedClassName} from 'utils/styling-utils';

import AbstractSeries from './abstract-series';

interface HeatmapDatum {
  x: number;
  y: number;
  value?: number;
  style?: React.CSSProperties;
  [key: string]: number | string | boolean | React.CSSProperties | undefined | null;
}

interface HeatmapSeriesProps {
  animation?: AnimationStyle | null;
  className?: string;
  data?: HeatmapDatum[];
  marginLeft?: number;
  marginTop?: number;
  style?: React.CSSProperties & {rectStyle?: React.CSSProperties};
}

const predefinedClassName = 'rv-xy-plot__series rv-xy-plot__series--heatmap';

class HeatmapSeries extends AbstractSeries {
  static getParentConfig(attr: string): {isDomainAdjustmentNeeded: boolean} {
    const isDomainAdjustmentNeeded = attr === 'x' || attr === 'y';
    return {isDomainAdjustmentNeeded};
  }

  render() {
    const props = this.props as HeatmapSeriesProps;
    const {
      animation,
      className,
      data = [],
      marginLeft = 0,
      marginTop = 0,
      style = {}
    } = props;
    if (!data || data.length === 0) {
      return null;
    }
    if (animation) {
      return (
        <Animation {...(this.props as HeatmapSeriesProps)} animatedProps={ANIMATED_SERIES_PROPS}>
          <HeatmapSeries {...(this.props as HeatmapSeriesProps)} animation={null} />
        </Animation>
      );
    }
    const rectStyle = (style as {rectStyle?: React.CSSProperties}).rectStyle || {};
    const x = this._getAttributeFunctor('x') as (d: HeatmapDatum) => number;
    const y = this._getAttributeFunctor('y') as (d: HeatmapDatum) => number;
    const opacity = this._getAttributeFunctor('opacity') as (d: HeatmapDatum) => number | undefined;
    const fill = (this._getAttributeFunctor('fill') || this._getAttributeFunctor('color')) as (d: HeatmapDatum) => string | undefined;
    const stroke = (this._getAttributeFunctor('stroke') || this._getAttributeFunctor('color')) as (d: HeatmapDatum) => string | undefined;
    const xDistance = this._getScaleDistance('x');
    const yDistance = this._getScaleDistance('y');
    return (
      <g
        className={getCombinedClassName(predefinedClassName, className)}
        transform={`translate(${marginLeft},${marginTop})`}
      >
        {data.map((d: HeatmapDatum, i: number) => {
          const attrs: Record<string, unknown> = {
            style: {
              stroke: (stroke && stroke(d)) || undefined,
              fill: (fill && fill(d)) || undefined,
              opacity: (opacity && opacity(d)) || undefined,
              ...style
            },
            ...rectStyle,
            x: x(d) - xDistance / 2,
            y: y(d) - yDistance / 2,
            width: xDistance,
            height: yDistance,
            onClick: (e: React.SyntheticEvent) => this._valueClickHandler(d, e),
            onContextMenu: (e: React.SyntheticEvent) => this._valueRightClickHandler(d, e),
            onMouseOver: (e: React.SyntheticEvent) => this._valueMouseOverHandler(d, e),
            onMouseOut: (e: React.SyntheticEvent) => this._valueMouseOutHandler(d, e)
          };
          return <rect key={i} {...(attrs as React.SVGProps<SVGRectElement>)} />;
        })}
      </g>
    );
  }
}

HeatmapSeries.propTypes = {
  ...AbstractSeries.propTypes
};

HeatmapSeries.displayName = 'HeatmapSeries';

export default HeatmapSeries;
