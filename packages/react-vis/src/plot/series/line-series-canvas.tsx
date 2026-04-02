// Copyright (c) 2017 Uber Technologies, Inc.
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
import PropTypes from 'prop-types';
import {rgb} from 'd3-color';
import * as d3Shape from 'd3-shape';
import React from 'react';

import {DEFAULT_OPACITY} from 'theme';
import {getAttributeFunctor, getAttributeValue} from 'utils/scales-utils';
import AbstractSeries from './abstract-series';

class LineSeriesCanvas extends AbstractSeries {
  static get requiresSVG() {
    return false;
  }

  static get isCanvas() {
    return true;
  }

  static renderLayer(props: Record<string, any>, ctx: CanvasRenderingContext2D) {
    const {
      curve,
      data,
      marginLeft = 0,
      marginTop = 0,
      strokeWidth,
      strokeDasharray
    } = props as Record<string, any>;
    if (!data || data.length === 0) {
      return;
    }

    const x = getAttributeFunctor(props as any, 'x') as (d: any) => number;
    const y = getAttributeFunctor(props as any, 'y') as (d: any) => number;
    const stroke =
      (getAttributeValue(props as any, 'stroke') || getAttributeValue(props as any, 'color')) as string;
    const strokeColor = rgb(stroke);
    const newOpacity = getAttributeValue(props as any, 'opacity');
    const opacity = Number.isFinite(newOpacity as number) ? (newOpacity as number) : DEFAULT_OPACITY;
    let line: any = d3Shape.line();
    line = line.x((row: any) => x(row) + marginLeft).y((row: any) => y(row) + marginTop);
    if (typeof curve === 'string' && (d3Shape as any)[curve]) {
      line = line.curve((d3Shape as any)[curve]);
    } else if (typeof curve === 'function') {
      line = line.curve(curve as any);
    }

    ctx.beginPath();
    ctx.strokeStyle = `rgba(${strokeColor.r}, ${strokeColor.g}, ${strokeColor.b}, ${opacity})`;
    ctx.lineWidth = strokeWidth;

    if (strokeDasharray) {
      ctx.setLineDash(strokeDasharray as any);
    }

    // line.context can be null in typings; assert for runtime
    (line.context as any)(ctx)(data);
    ctx.stroke();
    ctx.closePath();
    // set back to default
    ctx.lineWidth = 1;
    ctx.setLineDash([]);
  }

  render() {
    return <div />;
  }
}

LineSeriesCanvas.displayName = 'LineSeriesCanvas';
LineSeriesCanvas.defaultProps = {
  ...AbstractSeries.defaultProps,
  strokeWidth: 2
};

LineSeriesCanvas.propTypes = {
  ...AbstractSeries.propTypes,
  strokeWidth: PropTypes.number
};

export default LineSeriesCanvas;
