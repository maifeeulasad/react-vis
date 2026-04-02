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

import Animation from 'animation';
import {DEFAULT_OPACITY} from 'theme';
import {ANIMATED_SERIES_PROPS} from 'utils/series-utils';
import {warning} from 'utils/react-utils';
import {getCombinedClassName} from 'utils/styling-utils';

import AbstractSeries from './abstract-series';

interface DataPoint {
  x?: number;
  y?: number;
  // other properties on a data point are usually numeric or small scalars
  [key: string]: number | string | boolean | null | undefined;
}

type XYAccessor = (d: DataPoint) => number;

type CurveType = keyof typeof d3Shape | Function | null | undefined;

import type {AnimationStyle} from 'animation';

interface AreaSeriesProps {
  animation?: AnimationStyle | null;
  className?: string;
  curve?: CurveType;
  data?: DataPoint[];
  marginLeft?: number;
  marginTop?: number;
  style?: React.CSSProperties;
  nullAccessor?: (d: DataPoint) => boolean;
  getNull?: (d: DataPoint) => boolean;
}

const predefinedClassName = 'rv-xy-plot__series rv-xy-plot__series--line';

class AreaSeries extends AbstractSeries {
  _renderArea(
    data: DataPoint[],
    x: XYAccessor,
    y0: XYAccessor,
    y: XYAccessor,
    curve: CurveType,
    getNull: (d: DataPoint) => boolean
  ): string {
    // Prefer to rely on d3-shape inferred types where available; only localize dynamic lookups.
    let area = d3Shape.area<DataPoint>();
    if (curve != null) {
      if (typeof curve === 'string' && (d3Shape as any)[curve]) {
        // dynamic curve lookup on the d3-shape module (keys like 'curveBasis')
        area = area.curve((d3Shape as any)[curve]);
      } else if (typeof curve === 'function') {
        area = area.curve(curve as unknown as any);
      }
    }
    area = area.defined(getNull);
    area = area.x(x).y0(y0).y1(y);
    // area(data) returns a string or null
    const result = area(data);
    return result == null ? '' : result;
  }

  render() {
    const {
      animation,
      className,
      curve,
      data,
      marginLeft = 0,
      marginTop = 0,
      style,
      nullAccessor,
      getNull
    } = this.props as AreaSeriesProps;

    if (nullAccessor) {
      warning('nullAccessor has been renamed to getNull', true);
    }

    if (!data || data.length === 0) {
      return null;
    }

    if (animation) {
      return (
        <Animation {...(this.props as AreaSeriesProps)} animatedProps={ANIMATED_SERIES_PROPS}>
          <AreaSeries {...(this.props as AreaSeriesProps)} animation={null} />
        </Animation>
      );
    }

    const x = this._getAttributeFunctor('x') as XYAccessor;
    const y = this._getAttributeFunctor('y') as XYAccessor;
    const y0 = this._getAttr0Functor('y') as XYAccessor;
    const stroke = (this._getAttributeValue('stroke') || this._getAttributeValue('color')) as string | undefined;
    const fill = (this._getAttributeValue('fill') || this._getAttributeValue('color')) as string | undefined;
    const newOpacity = this._getAttributeValue('opacity');
    const opacity = Number.isFinite(newOpacity as number) ? (newOpacity as number) : DEFAULT_OPACITY;
    const getNullFn = nullAccessor ?? getNull ?? (() => true);
    const d = this._renderArea(data as DataPoint[], x, y0, y, curve as CurveType, getNullFn);

    return (
      <path
        d={d}
        className={getCombinedClassName(predefinedClassName, className)}
        transform={`translate(${marginLeft},${marginTop})`}
        onMouseOver={this._seriesMouseOverHandler}
        onMouseOut={this._seriesMouseOutHandler}
        onClick={this._seriesClickHandler}
        onContextMenu={this._seriesRightClickHandler}
        style={{
          opacity,
          stroke: stroke as any,
          fill: fill as any,
          ...style
        }}
      />
    );
  }
}

AreaSeries.displayName = 'AreaSeries';

// Keep runtime PropTypes/defaultProps for JS consumers
(AreaSeries as any).propTypes = {
  ...AbstractSeries.propTypes,
  getNull: PropTypes.func
};
(AreaSeries as any).defaultProps = {
  ...AbstractSeries.defaultProps,
  getNull: () => true
};

export default AreaSeries;
