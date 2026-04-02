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
import * as d3Shape from 'd3-shape';

import type {AnimationStyle} from 'animation';
import Animation from 'animation';

interface DataPoint {
  x?: number;
  y?: number;
  [key: string]: number | string | boolean | null | undefined;
}

type XYAccessor = (d: DataPoint) => number;

type CurveType = keyof typeof d3Shape | Function | null | undefined;
import {DEFAULT_OPACITY} from 'theme';
import {ANIMATED_SERIES_PROPS} from 'utils/series-utils';
import {warning} from 'utils/react-utils';
import {getCombinedClassName} from 'utils/styling-utils';

import AbstractSeries from './abstract-series';

const predefinedClassName = 'rv-xy-plot__series rv-xy-plot__series--line';

const STROKE_STYLES = {
  dashed: '6, 2',
  solid: null
};

type StrokeStyle = keyof typeof STROKE_STYLES;

interface LineSeriesProps {
  animation?: AnimationStyle | null;
  className?: string;
  curve?: CurveType;
  data?: DataPoint[];
  marginLeft?: number;
  marginTop?: number;
  strokeDasharray?: string | undefined;
  strokeStyle?: string | undefined;
  strokeWidth?: number | undefined;
  style?: React.CSSProperties;
  nullAccessor?: (d: DataPoint) => boolean;
  getNull?: (d: DataPoint) => boolean;
}

class LineSeries extends AbstractSeries {
  static displayName = 'LineSeries';

  _renderLine(data: DataPoint[], x: XYAccessor, y: XYAccessor, curve: CurveType, getNull: (d: DataPoint) => boolean) {
    let line = d3Shape.line<DataPoint>();
    if (curve !== null) {
      if (typeof curve === 'string' && (d3Shape as any)[curve]) {
        line = line.curve((d3Shape as any)[curve]);
      } else if (typeof curve === 'function') {
        line = line.curve(curve as unknown as any);
      }
    }
    line = line.defined(getNull);
    line = line.x(x).y(y);
    const result = line(data);
    return result == null ? '' : result;
  }

  render() {
    const {
      animation,
      className,
      data,
      curve,
      marginLeft = 0,
      marginTop = 0,
      strokeDasharray,
      strokeStyle,
      strokeWidth,
      style,
      nullAccessor,
      getNull
    } = this.props as LineSeriesProps;

    if (nullAccessor) {
      warning('nullAccessor has been renamed to getNull', true);
    }

    if (!data) {
      return null;
    }

    if (animation) {
      return (
        <Animation {...(this.props as LineSeriesProps)} animatedProps={ANIMATED_SERIES_PROPS}>
          <LineSeries {...(this.props as LineSeriesProps)} animation={null} />
        </Animation>
      );
    }

    const x = this._getAttributeFunctor('x') as XYAccessor;
    const y = this._getAttributeFunctor('y') as XYAccessor;
    const stroke = (this._getAttributeValue('stroke') || this._getAttributeValue('color')) as string | undefined;
    const newOpacity = this._getAttributeValue('opacity');
    const opacity = Number.isFinite(newOpacity as number) ? (newOpacity as number) : DEFAULT_OPACITY;
    const getNullFn = nullAccessor ?? getNull ?? (() => true);
    const d = this._renderLine(data as DataPoint[], x, y, curve as CurveType, getNullFn);

    const strokeStyleKey = (strokeStyle as StrokeStyle) || ('solid' as StrokeStyle);
    return (
      <path
        d={d || undefined}
        className={getCombinedClassName(predefinedClassName, className)}
        transform={`translate(${marginLeft},${marginTop})`}
        onMouseOver={this._seriesMouseOverHandler}
        onMouseOut={this._seriesMouseOutHandler}
        onClick={this._seriesClickHandler}
        onContextMenu={this._seriesRightClickHandler}
        style={{
          opacity,
          strokeDasharray: STROKE_STYLES[strokeStyleKey] || strokeDasharray,
          strokeWidth,
          stroke,
          ...style
        }}
      />
    );
  }
}

// Keep runtime propTypes/defaultProps for JS consumers
(LineSeries as any).propTypes = {
  ...(AbstractSeries as any).propTypes,
  strokeStyle: PropTypes.oneOf(Object.keys(STROKE_STYLES)),
  curve: PropTypes.oneOfType([PropTypes.string, PropTypes.func]),
  getNull: PropTypes.func
};
(LineSeries as any).defaultProps = {
  ...(AbstractSeries as any).defaultProps,
  strokeStyle: 'solid',
  style: {},
  opacity: 1,
  curve: null,
  className: '',
  getNull: () => true
};

export default LineSeries;
