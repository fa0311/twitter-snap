import split from 'graphemesplit'
import type {CSSProperties, ReactElement} from 'react'

import type {ExtractGroups} from '../../../app.js'
import type {SnapRenderColorUtils} from '../../../utils/render.js'
import {splitLineBreak} from '../../../utils/text.js'
import type {PixivData} from '../type.js'

const htmlReplace = (text: string): string => {
  return text.replaceAll('&lt;', '<').replaceAll('&gt;', '>').replaceAll('&amp;#44;', ',')
}

type Matcher = {
  text: string
  reg: RegExp
  render: (item: string) => ReactElement[] | undefined
}

const match = <T extends string>(text: T, callback: (groups: ExtractGroups<T>) => ReactElement[]): Matcher => {
  const reg = new RegExp(text)
  return {
    text,
    reg,
    render: (item) => {
      const groups = reg.exec(item)?.groups
      // Named capture groups are only known statically through the pattern literal.
      return groups && callback(groups as ExtractGroups<T>)
    },
  }
}

const textWrap = (text: string, style: CSSProperties) => {
  const trueSplit = split(text).map((char, index) => ({char, index}))
  return splitLineBreak(trueSplit).map((unit, index) => (
    <span key={index} style={{display: 'flex'}}>
      {unit.map((item) => (
        <span key={item.index} style={style}>
          {item.char}
        </span>
      ))}
    </span>
  ))
}

// The dark ones are the colors of pixiv's own dark theme
const getColors = (dark: boolean) =>
  dark ? {title: '#f5f5f5', text: '#d6d6d6', link: '#669fc2'} : {title: '#000000', text: '#474747', link: '#3d7699'}

const htmlParse = (text: string, colors: ReturnType<typeof getColors>): ReactElement[] => {
  const replace = [
    match('<a href="(?<url>.*?)" target="_blank">(?<text>.*?)</a>', ({text}) => {
      return textWrap(text, {color: colors.link})
    }),
    match('<strong>(?<text>.*?)</strong>', ({text}) => {
      return textWrap(text, {fontWeight: 'bold'})
    }),
  ]

  const parsedText = text.split('<br />').map((item, index) => {
    if (item === '') {
      return <div key={index} style={{height: '1em'}}></div>
    } else {
      const data = replace.reduce((acc, e) => acc.flatMap((item) => item.split(e.text)), [item])
      const child = data.map((item) => {
        return replace.find((e) => e.reg.test(item))?.render(item) ?? textWrap(item, {color: colors.text})
      })

      return (
        <div key={index} style={{display: 'flex', flexDirection: 'row', margin: 0, flexWrap: 'wrap'}}>
          {child}
        </div>
      )
    }
  })

  return parsedText
}

export const pixivRender = async (data: PixivData, utils: SnapRenderColorUtils) => {
  const margin: number = 30
  const padding: number = 12
  const colors = getColors(utils.element.getDark())
  const rawAssetsUrl = 'https://raw.githubusercontent.com/fa0311/twitter-snap-core/main/assets'

  const imageList = await Promise.all(
    data.illust.map(async (item) => {
      const image = await fetch(item.urls.original, {
        headers: {
          referer: 'https://www.pixiv.net/',
        },
      })
      const type = image.headers.get('content-type')
      const base64 = Buffer.from(await image.arrayBuffer()).toString('base64')
      return `data:${type};base64,${base64}`
    }),
  )

  const userImage = await (async () => {
    const image = await fetch(data.meta.user.imageBig, {
      headers: {
        referer: 'https://www.pixiv.net/',
      },
    })
    const type = image.headers.get('content-type')
    const base64 = Buffer.from(await image.arrayBuffer()).toString('base64')
    return `data:${type};base64,${base64}`
  })()

  return (
    <div
      style={{
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        width: '100%',
        height: '100%',
        padding: utils.element.applyScale(margin),
        background: utils.element.getGradient(),
      }}
    >
      <div
        style={{
          width: '100%',
          background: utils.element.getDark() ? '#000000' : '#ffffff',
          display: 'flex',
          flexDirection: 'column',
          borderRadius: utils.element.applyScale(10),
          padding: utils.element.applyScale(padding),
          gap: utils.element.applyScale(4),
          boxShadow: utils.element.getBoxShadow(),
        }}
      >
        {imageList.map((item, index) => {
          return <img key={index} src={item.toString()} style={{width: '100%'}} />
        })}
        <p
          style={{
            color: colors.title,
            fontSize: utils.element.applyScale(16),
            fontWeight: 'bold',
            margin: utils.element.applyScales([4, 0]),
          }}
        >
          {data.meta.illust.illustTitle}
        </p>
        <div
          style={{
            display: 'flex',
            color: colors.text,
            fontSize: utils.element.applyScale(12),
            flexDirection: 'column',
          }}
        >
          {...htmlParse(htmlReplace(data.meta.illust.description), colors)}
        </div>
        <div
          style={{
            display: 'flex',
            flexDirection: 'row',
            flexWrap: 'wrap',
            margin: utils.element.applyScales([4, 0]),
            gap: utils.element.applyScale(4),
          }}
        >
          {data.meta.illust.xRestrict === 1 && (
            <p
              style={{
                color: '#ff0000',
                fontWeight: 'bold',
                fontSize: utils.element.applyScale(12),
                margin: 0,
              }}
            >
              {'R-18'}
            </p>
          )}

          {data.meta.illust.isOriginal && (
            <p
              style={{
                color: colors.link,
                fontWeight: 'bold',
                fontSize: utils.element.applyScale(12),
                margin: 0,
              }}
            >
              {'Original'}
            </p>
          )}

          {data.meta.illust.tags?.tags
            ?.filter((item) => item.tag !== 'R-18')
            ?.map((item, index) => {
              return (
                <p
                  key={index}
                  style={{
                    color: colors.link,
                    fontWeight: item.tag === 'R-18' ? 'bold' : 'normal',
                    fontSize: utils.element.applyScale(12),
                    margin: 0,
                  }}
                >
                  {`#${item.tag}`}
                </p>
              )
            })}
        </div>

        <div
          style={{
            display: 'flex',
            flexDirection: 'row',
            alignItems: 'center',
          }}
        >
          <img
            src={`${rawAssetsUrl}/pixiv/likes.png`}
            style={{
              width: utils.element.applyScale(12),
              margin: 0,
            }}
          />
          <p
            style={{
              color: '#858585',
              fontSize: utils.element.applyScale(12),
              margin: utils.element.applyScales([0, 16, 0, 4]),
            }}
          >
            {data.meta.illust.likeCount.toString().replaceAll(/\B(?=(\d{3})+(?!\d))/g, ',')}
          </p>
          <img
            src={`${rawAssetsUrl}/pixiv/bookmarks.png`}
            style={{
              width: utils.element.applyScale(12),
              margin: 0,
            }}
          />
          <p
            style={{
              color: '#858585',
              fontSize: utils.element.applyScale(12),
              margin: utils.element.applyScales([0, 16, 0, 4]),
            }}
          >
            {data.meta.illust.bookmarkCount.toString().replaceAll(/\B(?=(\d{3})+(?!\d))/g, ',')}
          </p>

          <img
            src={`${rawAssetsUrl}/pixiv/views.png`}
            style={{
              width: utils.element.applyScale(12),
              margin: 0,
            }}
          />
          <p
            style={{
              color: '#858585',
              fontSize: utils.element.applyScale(12),
              margin: utils.element.applyScales([0, 16, 0, 4]),
            }}
          >
            {data.meta.illust.viewCount.toString().replaceAll(/\B(?=(\d{3})+(?!\d))/g, ',')}
          </p>
        </div>

        <p
          style={{
            color: '#858585',
            fontSize: utils.element.applyScale(12),
            margin: utils.element.applyScales([4, 0]),
          }}
        >
          {new Date(data.meta.illust.createDate).toLocaleString('en-US', {
            year: 'numeric',
            month: 'long',
            day: 'numeric',
            hour: 'numeric',
            minute: 'numeric',
            hour12: true,
          })}
        </p>

        <div
          style={{
            display: 'flex',
            flexDirection: 'row',
            margin: utils.element.applyScales([4, 0, 4, 4]),
          }}
        >
          <img
            alt="User Icon"
            src={userImage}
            style={{
              width: utils.element.applyScale(40),
              height: utils.element.applyScale(40),
              borderRadius: '50%',
              margin: utils.element.applyScales([0, 8, 0, 0]),
            }}
          />

          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'center',
            }}
          >
            <p
              style={{
                color: colors.text,
                fontWeight: 'bold',
                margin: utils.element.applyScale(4),
                fontSize: utils.element.applyScale(12),
              }}
            >
              {data.meta.illust.userName}
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
