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

import PropTypes from 'prop-types';
import {voronoi} from 'd3-voronoi';
import {PureComponent} from 'react';

import {AnimationPropType} from 'animation';
import {
  getAttributeFunctor,
  getAttr0Functor,
  getAttributeValue,
  getScaleObjectFromProps,
  getScalePropTypesByAttribute
} from 'utils/scales-utils';

const propTypes = {
  ...getScalePropTypesByAttribute('x'),
  ...getScalePropTypesByAttribute('y'),
  ...getScalePropTypesByAttribute('size'),
  ...getScalePropTypesByAttribute('opacity'),
  ...getScalePropTypesByAttribute('color'),
  width: PropTypes.number,
  height: PropTypes.number,
  data: PropTypes.arrayOf(
    PropTypes.oneOfType([PropTypes.object, PropTypes.array])
  ),
  onValueMouseOver: PropTypes.func,
  onValueMouseOut: PropTypes.func,
  onValueClick: PropTypes.func,
  onValueRightClick: PropTypes.func,
  onSeriesMouseOver: PropTypes.func,
  onSeriesMouseOut: PropTypes.func,
  onSeriesClick: PropTypes.func,
  onSeriesRightClick: PropTypes.func,
  onNearestX: PropTypes.func,
  onNearestXY: PropTypes.func,
  style: PropTypes.object,
  animation: AnimationPropType,
  stack: PropTypes.bool
};

const defaultProps = {
  className: '',
  stack: false,
  style: {}
};

class AbstractSeries extends PureComponent<any, any> {
  props: any;
  context: any;
  setState: any;
  forceUpdate: any;
  state: any;
  refs: any;
  static propTypes: any;
  static defaultProps: any;
  static displayName?: string;
  /**
   * Get a default config for the parent.
   * @returns {Object} Empty config.
   */
  static getParentConfig(..._args: any[]) {
    return {};
  }

  /**
   * Tells the rest of the world that it requires SVG to work.
   * @returns {boolean} Result.
   */
  static get requiresSVG() {
    return true;
  }

  onParentMouseMove(event: any) {
    const {onNearestX, onNearestXY, data} = this.props;
    if ((!onNearestX && !onNearestXY) || !data) {
      return;
    }
    if (onNearestXY) {
      this._handleNearestXY(event);
    } else {
      this._handleNearestX(event);
    }
  }

  onParentTouchMove(e: any) {
    e.preventDefault();
    this.onParentMouseMove(e);
  }

  onParentTouchStart(e: any) {
    // prevent mouse event emulation
    e.preventDefault();
  }

  /**
   * Get the attr0 functor.
   * @param {string} attr Attribute name.
   * @returns {*} Functor.
   * @private
   */
  _getAttr0Functor(attr: string): any {
    return getAttr0Functor(this.props, attr);
  }

  /**
   * Get attribute functor.
   * @param {string} attr Attribute name
   * @returns {*} Functor.
   * @protected
   */
  _getAttributeFunctor(attr: string): any {
    return getAttributeFunctor(this.props, attr);
  }

  /**
   * Get the attribute value if it is available.
   * @param {string} attr Attribute name.
   * @returns {*} Attribute value if available, fallback value or undefined
   * otherwise.
   * @protected
   */
  _getAttributeValue(attr: string): any {
    return getAttributeValue(this.props, attr);
  }

  /**
   * Get the scale object distance by the attribute from the list of properties.
   * @param {string} attr Attribute name.
   * @returns {number} Scale distance.
   * @protected
   */
  _getScaleDistance(attr: string): number {
    const scaleObject = getScaleObjectFromProps(this.props, attr);
    return scaleObject ? scaleObject.distance : 0;
  }

  _getXYCoordinateInContainer(event: any): {x: number; y: number} {
    const {marginTop = 0, marginLeft = 0} = this.props;
    const {nativeEvent: evt, currentTarget} = event;
    const rect = currentTarget.getBoundingClientRect();
    let x = evt.clientX;
    let y = evt.clientY;
    if (evt.type === 'touchmove') {
      x = evt.touches[0].pageX;
      y = evt.touches[0].pageY;
    }
    return {
      x: x - rect.left - currentTarget.clientLeft - marginLeft,
      y: y - rect.top - currentTarget.clientTop - marginTop
    };
  }

  _handleNearestX(event: any) {
    const {onNearestX, data} = this.props;
    if (!onNearestX || !data) {
      return;
    }

    let minDistance = Number.POSITIVE_INFINITY;
    let value: any = null;
    let valueIndex: number | null = null;

    const coordinate = this._getXYCoordinateInContainer(event);
    const xScaleFn = this._getAttributeFunctor('x');
    if (!xScaleFn) {
      return;
    }

    data.forEach((item: any, i: number) => {
      const currentCoordinate = xScaleFn(item);
      const newDistance = Math.abs(coordinate.x - currentCoordinate);
      if (newDistance < minDistance) {
        minDistance = newDistance;
        value = item;
        valueIndex = i;
      }
    });
    if (!value) {
      return;
    }
    onNearestX(value, {
      innerX: xScaleFn(value),
      index: valueIndex,
      event: event.nativeEvent
    });
  }

  _handleNearestXY(event: any) {
    const {onNearestXY, data} = this.props;
    if (!onNearestXY || !data) {
      return;
    }

    const coordinate = this._getXYCoordinateInContainer(event);
    const xScaleFn = this._getAttributeFunctor('x');
    const yScaleFn = this._getAttributeFunctor('y');
    if (!xScaleFn || !yScaleFn) {
      return;
    }

    // Create a voronoi with each node center points
    const voronoiInstance = (voronoi() as any)
      .x(xScaleFn)
      .y(yScaleFn);

    const foundPoint = (voronoiInstance(data) as any).find(coordinate.x, coordinate.y) as any;
    if (!foundPoint) {
      return;
    }
    const value = foundPoint.data;

    if (!value) {
      return;
    }
    onNearestXY(value, {
      innerX: foundPoint[0],
      innerY: foundPoint[1],
      index: foundPoint.index,
      event: event.nativeEvent
    });
  }

  /**
   * Click handler for the entire series.
   * @param {Object} event Event.
   * @protected
   */
  _seriesClickHandler = (event: any) => {
    const {onSeriesClick} = this.props;
    if (onSeriesClick) {
      onSeriesClick({event});
    }
  };

  /**
   * Mouse out handler for the entire series.
   * @param {Object} event Event.
   * @protected
   */
  _seriesMouseOutHandler = (event: any) => {
    const {onSeriesMouseOut} = this.props;
    if (onSeriesMouseOut) {
      onSeriesMouseOut({event});
    }
  };

  /**
   * Mouse over handler for the entire series.
   * @param {Object} event Event.
   * @protected
   */
  _seriesMouseOverHandler = (event: any) => {
    const {onSeriesMouseOver} = this.props;
    if (onSeriesMouseOver) {
      onSeriesMouseOver({event});
    }
  };

  /**
   * Right Click handler for the entire series.
   * @param {Object} event Event.
   * @protected
   */
  _seriesRightClickHandler = (event: any) => {
    const {onSeriesRightClick} = this.props;
    if (onSeriesRightClick) {
      onSeriesRightClick({event});
    }
  };

  /**
   * Click handler for the specific series' value.
   * @param {Object} d Value object
   * @param {Object} event Event.
   * @protected
   */
  _valueClickHandler = (d: any, event: any) => {
    const {onValueClick, onSeriesClick} = this.props;
    if (onValueClick) {
      onValueClick(d, {event});
    }
    if (onSeriesClick) {
      onSeriesClick({event});
    }
  };

  _valueRightClickHandler = (d: any, event: any) => {
    const {onValueRightClick, onSeriesRightClick} = this.props;
    if (onValueRightClick) {
      onValueRightClick(d, {event});
    }
    if (onSeriesRightClick) {
      onSeriesRightClick({event});
    }
  };

  /**
   * Mouse out handler for the specific series' value.
   * @param {Object} d Value object
   * @param {Object} event Event.
   * @protected
   */
  _valueMouseOutHandler = (d: any, event: any) => {
    const {onValueMouseOut, onSeriesMouseOut} = this.props;
    if (onValueMouseOut) {
      onValueMouseOut(d, {event});
    }
    if (onSeriesMouseOut) {
      onSeriesMouseOut({event});
    }
  };

  /**
   * Mouse over handler for the specific series' value.
   * @param {Object} d Value object
   * @param {Object} event Event.
   * @protected
   */
  _valueMouseOverHandler = (d: any, event: any) => {
    const {onValueMouseOver, onSeriesMouseOver} = this.props;
    if (onValueMouseOver) {
      onValueMouseOver(d, {event});
    }
    if (onSeriesMouseOver) {
      onSeriesMouseOver({event});
    }
  };
}

// expose runtime propTypes/defaultProps for JS consumers
(AbstractSeries as any).propTypes = propTypes;
(AbstractSeries as any).defaultProps = defaultProps;

AbstractSeries.displayName = 'AbstractSeries';
AbstractSeries.propTypes = propTypes;
AbstractSeries.defaultProps = defaultProps;

export default AbstractSeries;
