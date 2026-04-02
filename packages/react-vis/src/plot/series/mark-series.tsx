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
import PropTypes from 'prop-types';

import Animation from 'animation';
import {ANIMATED_SERIES_PROPS} from 'utils/series-utils';
import {warning} from 'utils/react-utils';
import {getCombinedClassName} from 'utils/styling-utils';
import {DEFAULT_SIZE, DEFAULT_OPACITY} from 'theme';

import AbstractSeries from './abstract-series';

type Primitive = string | number | boolean | null | undefined;

type DataPoint = Record<string, Primitive | Primitive[] | Record<string, Primitive>>;

type FillAccessor = (d: DataPoint) => string | undefined;
type StrokeAccessor = (d: DataPoint) => string | undefined;
type SizeAccessor = (d: DataPoint) => number | undefined;
type OpacityAccessor = (d: DataPoint) => number | undefined;
type XYAccessor = (d: DataPoint) => number;

interface ScalingFunctions {
  fill?: FillAccessor;
  opacity?: OpacityAccessor;
  size?: SizeAccessor;
  stroke?: StrokeAccessor;
  x: XYAccessor;
  y: XYAccessor;
}

interface MarkSeriesProps {
  animation?: object | null;
  className?: string;
  data?: DataPoint[];
  marginLeft?: number;
  marginTop?: number;
  strokeWidth?: number;
  style?: React.CSSProperties;
  nullAccessor?: ((d: DataPoint) => boolean) | undefined;
  getNull?: ((d: DataPoint) => boolean) | undefined;
}

const predefinedClassName = 'rv-xy-plot__series rv-xy-plot__series--mark';
const DEFAULT_STROKE_WIDTH = 1;

class MarkSeries extends AbstractSeries {
  props!: MarkSeriesProps;

  _renderCircle(
    d: DataPoint,
    i: number,
    strokeWidth: number | undefined,
    style: React.CSSProperties | undefined,
    scalingFunctions: ScalingFunctions
  ) {
    const {fill, opacity, size, stroke, x, y} = scalingFunctions;

    const attrs = {
      r: size ? size(d) ?? DEFAULT_SIZE : DEFAULT_SIZE,
      cx: x(d),
      cy: y(d),
      style: {
        opacity: opacity ? opacity(d) ?? DEFAULT_OPACITY : DEFAULT_OPACITY,
        stroke: stroke ? stroke(d) : undefined,
        fill: fill ? fill(d) : undefined,
        strokeWidth: strokeWidth ?? DEFAULT_STROKE_WIDTH,
        ...style
      },
      key: i,
      onClick: (e: React.MouseEvent<SVGCircleElement>) => this._valueClickHandler(d, e),
      onContextMenu: (e: React.MouseEvent<SVGCircleElement>) => this._valueRightClickHandler(d, e),
      onMouseOver: (e: React.MouseEvent<SVGCircleElement>) => this._valueMouseOverHandler(d, e),
      onMouseOut: (e: React.MouseEvent<SVGCircleElement>) => this._valueMouseOutHandler(d, e)
    };
    return <circle {...(attrs as any)} />;
  }

  render() {
    const {
      animation,
      className,
      data,
      marginLeft = 0,
      marginTop = 0,
      strokeWidth,
      style
    } = this.props as MarkSeriesProps;

    if ((this.props as any).nullAccessor) {
      // backward compat warning
      warning('nullAccessor has been renamed to getNull', true);
    }

    const getNullFn = (this.props as any).nullAccessor || (this.props as any).getNull || (() => true);

    if (!data || data.length === 0) {
      return null;
    }

    if (animation) {
      return (
        <Animation {...(this.props as any)} animatedProps={ANIMATED_SERIES_PROPS}>
          <MarkSeries {...(this.props as any)} animation={null} />
        </Animation>
      );
    }

    const scalingFunctions: ScalingFunctions = {
      fill: (this._getAttributeFunctor('fill') as unknown) as FillAccessor | undefined || (this._getAttributeFunctor('color') as unknown) as FillAccessor | undefined,
      opacity: (this._getAttributeFunctor('opacity') as unknown) as OpacityAccessor | undefined,
      size: (this._getAttributeFunctor('size') as unknown) as SizeAccessor | undefined,
      stroke: (this._getAttributeFunctor('stroke') as unknown) as StrokeAccessor | undefined || (this._getAttributeFunctor('color') as unknown) as StrokeAccessor | undefined,
      x: (this._getAttributeFunctor('x') as unknown) as XYAccessor,
      y: (this._getAttributeFunctor('y') as unknown) as XYAccessor
    };

    return (
      <g
        className={getCombinedClassName(predefinedClassName, className)}
        transform={`translate(${marginLeft},${marginTop})`}
      >
        {data.map((d: DataPoint, i: number) => {
          return (
            getNullFn(d) && this._renderCircle(d, i, strokeWidth, style, scalingFunctions)
          );
        })}
      </g>
    );
  }
}

MarkSeries.displayName = 'MarkSeries';
MarkSeries.propTypes = {
  ...AbstractSeries.propTypes,
  getNull: PropTypes.func,
  strokeWidth: PropTypes.number
};
MarkSeries.defaultProps = {
  getNull: () => true
};

export default MarkSeries;
