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

import {rgb} from 'd3-color';

import {DEFAULT_SIZE, DEFAULT_OPACITY} from 'theme';
import {getAttributeFunctor} from 'utils/scales-utils';

import AbstractSeries from './abstract-series';

interface SeriesRow {
  [key: string]: unknown;
}

interface MarkSeriesCanvasProps {
  data?: SeriesRow[];
  marginLeft?: number;
  marginTop?: number;
}

class MarkSeriesCanvas extends AbstractSeries {
  static get requiresSVG() {
    return false;
  }

  static get isCanvas() {
    return true;
  }

  static renderLayer(props: MarkSeriesCanvasProps, ctx: CanvasRenderingContext2D) {
    const {data, marginLeft = 0, marginTop = 0} = props;
    if (!data || data.length === 0) {
      return;
    }

    const x = (getAttributeFunctor(props as any, 'x') as ((d: SeriesRow) => number) | null) ?? (() => 0);
    const y = (getAttributeFunctor(props as any, 'y') as ((d: SeriesRow) => number) | null) ?? (() => 0);
    const size = (getAttributeFunctor(props as any, 'size') as ((d: SeriesRow) => number) | null) ?? (() => DEFAULT_SIZE);
    const fill = (getAttributeFunctor(props as any, 'fill') || getAttributeFunctor(props as any, 'color')) as ((d: SeriesRow) => string) | null;
    const stroke = (getAttributeFunctor(props as any, 'stroke') || getAttributeFunctor(props as any, 'color')) as ((d: SeriesRow) => string) | null;
    const opacity = (getAttributeFunctor(props as any, 'opacity') as ((d: SeriesRow) => number | undefined) | null) ?? null;

    data.forEach((row: SeriesRow) => {
      const fillVal = fill ? fill(row) : '#000';
      const strokeVal = stroke ? stroke(row) : fillVal;
      const fillColor = rgb(String(fillVal));
      const strokeColor = rgb(String(strokeVal));
      const rowOpacity = (opacity ? opacity(row) : undefined) ?? DEFAULT_OPACITY;
      ctx.beginPath();
      ctx.arc(
        x(row) + marginLeft,
        y(row) + marginTop,
        size(row),
        0,
        2 * Math.PI
      );
      ctx.fillStyle = `rgba(${fillColor.r}, ${fillColor.g}, ${fillColor.b}, ${rowOpacity})`;
      ctx.fill();
      ctx.strokeStyle = `rgba(${strokeColor.r}, ${strokeColor.g}, ${strokeColor.b}, ${rowOpacity})`;
      ctx.stroke();
    });
  }

  render() {
    return null;
  }
}

MarkSeriesCanvas.displayName = 'MarkSeriesCanvas';

MarkSeriesCanvas.propTypes = {
  ...AbstractSeries.propTypes
};

export default MarkSeriesCanvas;
