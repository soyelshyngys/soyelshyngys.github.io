// Lettering from the two medal references. Draw in die coordinates so the
// enamel, the recess map and the ribbon print can share the same artwork.
function dot(c, x, y, r) {
  c.beginPath()
  c.arc(x, y, r, 0, Math.PI * 2)
  c.fill()
}

function polygon(c, ...v) {
  c.beginPath()
  c.moveTo(v[0], v[1])
  for (let i = 2; i < v.length; i += 2) c.lineTo(v[i], v[i + 1])
  c.closePath()
  c.fill()
}

function registered(c, x, y, r) {
  c.save()
  c.translate(x, y)
  c.scale(r / 5, r / 5)
  c.strokeStyle = c.fillStyle
  c.lineWidth = 1
  c.beginPath()
  c.arc(0, 0, 4.5, 0, Math.PI * 2)
  c.stroke()
  c.beginPath()
  c.moveTo(-1.4, 2.6)
  c.lineTo(-1.4, -2.4)
  c.lineTo(0.3, -2.4)
  c.bezierCurveTo(2.5, -2.4, 2.5, 0.2, 0.3, 0.2)
  c.lineTo(-1.4, 0.2)
  c.moveTo(0.2, 0.2)
  c.lineTo(1.9, 2.6)
  c.stroke()
  c.restore()
}

function monogram(c, x, y) {
  c.save()
  c.translate(x, y)
  dot(c, 0, -10.7, 9.3)
  polygon(c, -19, 0, 19, 0, 19, 32, 9, 32, 7, 21, 4, 32, -4, 32, -7, 21, -9, 32, -19, 32)
  c.restore()
}

function distance(c, x, y, w, h) {
  c.save()
  c.translate(x, y)
  c.scale(w / 74, h / 32)
  polygon(c, 0, 0.6, 20, 0.6, 20, 7.2, 10.2, 31.4, 0.9, 31.4, 11, 8.3, 0, 8.3)
  c.beginPath()
  c.ellipse(31.2, 16, 11, 16, 0, 0, 2 * Math.PI)
  c.moveTo(34, 16)
  c.ellipse(31.2, 16, 2.8, 8, 0, 0, 2 * Math.PI)
  c.fill('evenodd')
  dot(c, 47.7, 26.5, 4.3)
  c.beginPath()
  c.moveTo(54.3, 9.5)
  c.bezierCurveTo(54.3, -3.6, 73.3, -2.3, 73.3, 8.1)
  c.quadraticCurveTo(73.3, 13, 69.7, 14.9)
  c.quadraticCurveTo(74, 16.2, 74, 21.9)
  c.bezierCurveTo(74, 35, 53.2, 35.6, 53.2, 21.5)
  c.lineTo(61.3, 21.5)
  c.bezierCurveTo(61.3, 26.8, 66, 25.8, 66, 21.8)
  c.quadraticCurveTo(66, 18.7, 61.3, 18.7)
  c.lineTo(61.3, 12.2)
  c.quadraticCurveTo(65.3, 12.2, 65.3, 9.2)
  c.bezierCurveTo(65.3, 5.5, 62, 5.6, 62, 9.5)
  c.fill()
  c.restore()
}

// Centre of the black roundel at (0,0), inside a 50-unit gold keyline.
export function mdot(c) {
  monogram(c, 0, -16.5)
  registered(c, 27, 11.5, 5.3)
  distance(c, -20, 18.5, 40, 16.5)
}

// 210 × 85 print area. Retain the caller's colour for the white fabric ink.
export function wordmark(c, wave = true) {
  c.save()
  c.fillRect(0, 20, 12.3, 32)
  // The counters in the R, O and A expose the underlying cast metal.
  c.beginPath()
  c.moveTo(14.5, 20)
  c.lineTo(34, 20)
  c.quadraticCurveTo(42, 20, 42, 28)
  c.quadraticCurveTo(42, 34, 37.5, 35)
  c.quadraticCurveTo(42, 36.2, 42, 41.5)
  c.lineTo(42, 52)
  c.lineTo(29.4, 52)
  c.lineTo(29.4, 42)
  c.quadraticCurveTo(29.4, 39.5, 26.8, 39.5)
  c.lineTo(26.8, 52)
  c.lineTo(14.5, 52)
  c.closePath()
  c.moveTo(26.8, 27)
  c.bezierCurveTo(30.5, 27, 30.5, 33, 26.8, 33)
  c.fill('evenodd')
  c.beginPath()
  c.moveTo(57.9, 19.6)
  c.bezierCurveTo(71.5, 19.6, 71.5, 23, 71.5, 36)
  c.bezierCurveTo(71.5, 49, 71.5, 52.4, 57.9, 52.4)
  c.bezierCurveTo(43.8, 52.4, 43.8, 49, 43.8, 36)
  c.bezierCurveTo(43.8, 23, 43.8, 19.6, 57.9, 19.6)
  c.moveTo(55.9, 30)
  c.bezierCurveTo(55.9, 26.6, 59.4, 26.6, 59.4, 30)
  c.lineTo(59.4, 42)
  c.bezierCurveTo(59.4, 45.4, 55.9, 45.4, 55.9, 42)
  c.fill('evenodd')
  for (const x of [73.5, 172.2]) {
    polygon(
      c,
      x,
      20,
      x + 12.3,
      20,
      x + 16.8,
      32,
      x + 16.8,
      20,
      x + 27.3,
      20,
      x + 27.3,
      52,
      x + 15.4,
      52,
      x + 10.9,
      40,
      x + 10.9,
      52,
      x,
      52,
    )
  }
  monogram(c, 122, 20)
  c.beginPath()
  c.moveTo(143, 52)
  c.lineTo(147.5, 20)
  c.lineTo(165, 20)
  c.lineTo(170, 52)
  c.lineTo(158.2, 52)
  c.lineTo(157.8, 46.2)
  c.lineTo(154.6, 46.2)
  c.lineTo(154.3, 52)
  c.closePath()
  c.moveTo(156.2, 28.5)
  c.lineTo(157.6, 40)
  c.lineTo(154.8, 40)
  c.fill('evenodd')
  registered(c, 205.4, 47.1, 4.5)
  distance(c, 0, 54, 74, 31)
  c.textAlign = 'left'
  c.textBaseline = 'alphabetic'
  c.font = '900 14px Arial,sans-serif'
  c.fillText('SHARM EL-SHEIKH', 78, 65, 121.5)
  c.font = '900 17px Arial,sans-serif'
  c.fillText('EGYPT', 78, 81, 54)
  polygon(c, 134, 84, 148.5, 71, 158, 76.8, 170.5, 66, 182.3, 76.8, 188.5, 72, 199.5, 83.7)
  if (wave) {
    c.beginPath()
    c.moveTo(134, 84)
    c.bezierCurveTo(157, 83, 162, 75.5, 179, 79)
    c.quadraticCurveTo(191, 81.5, 199, 83)
    c.bezierCurveTo(177, 81.1, 171, 82.2, 160.6, 84.4)
    c.lineTo(134, 85)
    c.fillStyle = '#0087a3'
    c.fill()
  }
  c.restore()
}

// The small condensed stamp above the main mark.
function finisher(c) {
  c.save()
  c.translate(215.5, 636.5)
  polygon(c, 0, 0, 8, 0, 8, 4, 3.9, 4, 3.9, 8, 7.5, 8, 7.5, 11.7, 3.9, 11.7, 3.9, 20, 0, 20)
  for (const x of [9, 24.7]) c.fillRect(x, 0, 3.8, 20)
  polygon(
    c,
    14,
    0,
    18,
    0,
    20.2,
    9,
    20.2,
    0,
    23.5,
    0,
    23.5,
    20,
    19.8,
    20,
    17.4,
    11,
    17.4,
    20,
    14,
    20,
  )
  c.beginPath()
  c.moveTo(39, 6)
  c.lineTo(35.2, 6)
  c.bezierCurveTo(35.2, 2, 33.4, 2.7, 33.4, 5)
  c.bezierCurveTo(33.4, 8.4, 39.1, 8.6, 39.1, 14.3)
  c.bezierCurveTo(39.1, 23.3, 29.5, 22.1, 29.5, 15.6)
  c.lineTo(29.5, 13.1)
  c.lineTo(33.4, 13.1)
  c.bezierCurveTo(33.4, 18.7, 35.3, 17.5, 35.3, 15.1)
  c.bezierCurveTo(35.3, 11.3, 29.6, 11.3, 29.6, 5.6)
  c.bezierCurveTo(29.6, -2.4, 39, -2.3, 39, 4.4)
  c.fill()
  for (const x of [40.2, 46]) c.fillRect(x, 0, 3.9, 20)
  c.fillRect(44, 7.6, 2.1, 3.8)
  polygon(
    c,
    51.2,
    0,
    59.2,
    0,
    59.2,
    4,
    55.1,
    4,
    55.1,
    7.6,
    58.8,
    7.6,
    58.8,
    11.4,
    55.1,
    11.4,
    55.1,
    16,
    59.4,
    16,
    59.4,
    20,
    51.2,
    20,
  )
  c.beginPath()
  c.moveTo(60.6, 0)
  c.lineTo(65.7, 0)
  c.quadraticCurveTo(70.4, 0, 70.4, 5.1)
  c.quadraticCurveTo(70.4, 9, 68.1, 9.6)
  c.quadraticCurveTo(70.3, 10.3, 70.3, 12.8)
  c.lineTo(70.3, 20)
  c.lineTo(66.3, 20)
  c.lineTo(66.3, 13.2)
  c.quadraticCurveTo(66.3, 11.1, 64.5, 11.1)
  c.lineTo(64.5, 20)
  c.lineTo(60.6, 20)
  c.closePath()
  c.moveTo(64.5, 3.5)
  c.bezierCurveTo(67.2, 3.5, 67.2, 8.1, 64.5, 8.1)
  c.fill('evenodd')
  c.restore()
}

function year(c) {
  c.save()
  c.translate(385.3, 636.5)
  for (const x of [0, 21.4]) {
    c.beginPath()
    c.moveTo(x, 7.6)
    c.lineTo(x, 5.9)
    c.bezierCurveTo(x, -2.4, x + 9.8, -2, x + 9.8, 5.1)
    c.bezierCurveTo(x + 9.8, 9.4, x + 7.3, 11, x + 4.6, 16.2)
    c.lineTo(x + 9.5, 16.2)
    c.lineTo(x + 9.5, 20)
    c.lineTo(x, 20)
    c.lineTo(x, 16.7)
    c.bezierCurveTo(x + 1.4, 12.3, x + 5.7, 8.3, x + 5.7, 5.1)
    c.bezierCurveTo(x + 5.7, 2.2, x + 3.8, 2.8, x + 3.8, 5.1)
    c.lineTo(x + 3.8, 7.6)
    c.fill()
  }
  c.beginPath()
  c.moveTo(10.7, 5.5)
  c.bezierCurveTo(10.7, -2.3, 20.5, -2.3, 20.5, 5.5)
  c.lineTo(20.5, 14.5)
  c.bezierCurveTo(20.5, 22.3, 10.7, 22.3, 10.7, 14.5)
  c.closePath()
  c.moveTo(14.7, 5.2)
  c.bezierCurveTo(14.7, 2.7, 16.5, 2.7, 16.5, 5.2)
  c.lineTo(16.5, 14.8)
  c.bezierCurveTo(16.5, 17.3, 14.7, 17.3, 14.7, 14.8)
  c.fill('evenodd')
  c.beginPath()
  c.moveTo(41.8, 6.2)
  c.lineTo(38, 6.2)
  c.bezierCurveTo(38, 2.4, 36, 2.9, 36, 5.1)
  c.lineTo(36, 8.4)
  c.bezierCurveTo(38.5, 6.5, 41.8, 7.9, 41.8, 11.9)
  c.lineTo(41.8, 14.8)
  c.bezierCurveTo(41.8, 22.2, 32, 22.2, 32, 14.8)
  c.lineTo(32, 5.6)
  c.bezierCurveTo(32, -2.4, 41.8, -2.5, 41.8, 5.1)
  c.closePath()
  c.moveTo(36, 12.6)
  c.bezierCurveTo(36, 10.3, 37.9, 10.3, 37.9, 12.6)
  c.lineTo(37.9, 14.8)
  c.bezierCurveTo(37.9, 17.3, 36, 17.3, 36, 14.8)
  c.fill('evenodd')
  c.restore()
}

function ankh(c) {
  c.beginPath()
  c.moveTo(195.4, 683)
  c.bezierCurveTo(201.8, 678.6, 202.6, 663.3, 195, 663.3)
  c.bezierCurveTo(187.5, 663.3, 188.2, 677.8, 195.4, 683)
  c.closePath()
  c.moveTo(195.1, 688.9)
  c.bezierCurveTo(208.1, 681, 209, 663.8, 199.7, 659.5)
  c.bezierCurveTo(188.3, 654.8, 199.2, 646.3, 197.8, 653.5)
  c.lineTo(200.5, 654.2)
  c.bezierCurveTo(203.5, 642, 190.7, 642.9, 188.5, 651.6)
  c.lineTo(195.1, 658.5)
  c.bezierCurveTo(182.1, 658.5, 181.5, 676.8, 195.1, 688.9)
  c.fill('evenodd')
  c.beginPath()
  c.moveTo(192.3, 698)
  c.bezierCurveTo(192, 687, 204.1, 682.5, 209.8, 684.7)
  c.bezierCurveTo(213.4, 686.1, 211.5, 691.5, 209.3, 691)
  c.bezierCurveTo(188, 688.5, 207.4, 738.7, 191.7, 733.6)
  c.bezierCurveTo(189.5, 732.8, 192.4, 727.9, 192.3, 722.2)
  c.fill()
  c.beginPath()
  c.moveTo(197.5, 689)
  c.bezierCurveTo(187.8, 693.7, 176.6, 694.3, 179.2, 685.9)
  c.bezierCurveTo(180.7, 681.4, 185.5, 689.6, 197, 685.4)
  c.fill()
}

export function enamel(c, color = '#0a090d', wave = true) {
  c.save()
  c.fillStyle = c.strokeStyle = color
  c.lineJoin = 'miter'
  c.lineCap = 'butt'
  c.lineWidth = 4.7
  for (const side of [1, -1]) {
    c.save()
    if (side < 0) {
      c.translate(640, 0)
      c.scale(-1, 1)
    }
    c.beginPath()
    c.moveTo(239, 558)
    c.lineTo(172.6, 668.1)
    c.lineTo(188, 668.1)
    c.moveTo(253, 569)
    c.lineTo(217.9, 624.8)
    c.lineTo(307, 624.8)
    c.moveTo(202.5, 668.1)
    c.lineTo(side > 0 ? 324.8 : 290.8, 668.1)
    c.stroke()
    ankh(c)
    c.restore()
  }
  finisher(c)
  year(c)
  c.translate(215, 656.2)
  wordmark(c, wave)
  c.restore()
}
