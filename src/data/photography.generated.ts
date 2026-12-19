// 此文件由 scripts/build-media.mjs 自动生成，请勿手工编辑
export interface PhotoAsset {
  id: string;
  thumbSrc: string;
  fullSrc: string;
  width: number;
  height: number;
}

export interface PhotoProject {
  id: string;
  title: string;
  group: "personal" | "tws";
  folder: string;
  photos: PhotoAsset[];
}

export interface FilmPhotoCard {
  projectId: string;
  projectTitle: string;
  group: "personal" | "tws";
  thumbSrc: string;
  photoIndex: number;
}

export const PHOTO_COUNTS = {
  all: 210,
  tws: 192,
  personal: 18,
} as const;

export const photoProjects: PhotoProject[] = [
  {
    "id": "personal-photography",
    "title": "个人摄影",
    "group": "personal",
    "folder": "个人摄影",
    "photos": [
      {
        "id": "personal-photography-0",
        "thumbSrc": "/media/thumbs/photography/personal-photography/61ad63c5386d.webp",
        "fullSrc": "/media/full/photography/personal-photography/61ad63c5386d.webp",
        "width": 1440,
        "height": 960
      },
      {
        "id": "personal-photography-1",
        "thumbSrc": "/media/thumbs/photography/personal-photography/5d1aed84eb1b.webp",
        "fullSrc": "/media/full/photography/personal-photography/5d1aed84eb1b.webp",
        "width": 1440,
        "height": 962
      },
      {
        "id": "personal-photography-2",
        "thumbSrc": "/media/thumbs/photography/personal-photography/53f404dcb962.webp",
        "fullSrc": "/media/full/photography/personal-photography/53f404dcb962.webp",
        "width": 1440,
        "height": 960
      },
      {
        "id": "personal-photography-3",
        "thumbSrc": "/media/thumbs/photography/personal-photography/da4a5c131491.webp",
        "fullSrc": "/media/full/photography/personal-photography/da4a5c131491.webp",
        "width": 1440,
        "height": 810
      },
      {
        "id": "personal-photography-4",
        "thumbSrc": "/media/thumbs/photography/personal-photography/b0f1db811442.webp",
        "fullSrc": "/media/full/photography/personal-photography/b0f1db811442.webp",
        "width": 1440,
        "height": 810
      },
      {
        "id": "personal-photography-5",
        "thumbSrc": "/media/thumbs/photography/personal-photography/639e18168abf.webp",
        "fullSrc": "/media/full/photography/personal-photography/639e18168abf.webp",
        "width": 1440,
        "height": 960
      },
      {
        "id": "personal-photography-6",
        "thumbSrc": "/media/thumbs/photography/personal-photography/7abf24de419f.webp",
        "fullSrc": "/media/full/photography/personal-photography/7abf24de419f.webp",
        "width": 1440,
        "height": 960
      },
      {
        "id": "personal-photography-7",
        "thumbSrc": "/media/thumbs/photography/personal-photography/0bd7b5717586.webp",
        "fullSrc": "/media/full/photography/personal-photography/0bd7b5717586.webp",
        "width": 1920,
        "height": 1280
      },
      {
        "id": "personal-photography-8",
        "thumbSrc": "/media/thumbs/photography/personal-photography/d82ed5cf0d83.webp",
        "fullSrc": "/media/full/photography/personal-photography/d82ed5cf0d83.webp",
        "width": 1349,
        "height": 899
      },
      {
        "id": "personal-photography-9",
        "thumbSrc": "/media/thumbs/photography/personal-photography/f844248ea7da.webp",
        "fullSrc": "/media/full/photography/personal-photography/f844248ea7da.webp",
        "width": 1620,
        "height": 1080
      },
      {
        "id": "personal-photography-10",
        "thumbSrc": "/media/thumbs/photography/personal-photography/942329396d9a.webp",
        "fullSrc": "/media/full/photography/personal-photography/942329396d9a.webp",
        "width": 1620,
        "height": 1080
      },
      {
        "id": "personal-photography-11",
        "thumbSrc": "/media/thumbs/photography/personal-photography/99f0259a35e2.webp",
        "fullSrc": "/media/full/photography/personal-photography/99f0259a35e2.webp",
        "width": 1080,
        "height": 1620
      },
      {
        "id": "personal-photography-12",
        "thumbSrc": "/media/thumbs/photography/personal-photography/b83ca2f5def5.webp",
        "fullSrc": "/media/full/photography/personal-photography/b83ca2f5def5.webp",
        "width": 1080,
        "height": 1620
      },
      {
        "id": "personal-photography-13",
        "thumbSrc": "/media/thumbs/photography/personal-photography/6b76b581eb5d.webp",
        "fullSrc": "/media/full/photography/personal-photography/6b76b581eb5d.webp",
        "width": 1080,
        "height": 1620
      },
      {
        "id": "personal-photography-14",
        "thumbSrc": "/media/thumbs/photography/personal-photography/9bebeae6014d.webp",
        "fullSrc": "/media/full/photography/personal-photography/9bebeae6014d.webp",
        "width": 1620,
        "height": 1080
      },
      {
        "id": "personal-photography-15",
        "thumbSrc": "/media/thumbs/photography/personal-photography/4180a28b33b2.webp",
        "fullSrc": "/media/full/photography/personal-photography/4180a28b33b2.webp",
        "width": 1620,
        "height": 1080
      },
      {
        "id": "personal-photography-16",
        "thumbSrc": "/media/thumbs/photography/personal-photography/3d2df4d4eeb0.webp",
        "fullSrc": "/media/full/photography/personal-photography/3d2df4d4eeb0.webp",
        "width": 1620,
        "height": 1080
      },
      {
        "id": "personal-photography-17",
        "thumbSrc": "/media/thumbs/photography/personal-photography/2163f5d652d8.webp",
        "fullSrc": "/media/full/photography/personal-photography/2163f5d652d8.webp",
        "width": 1620,
        "height": 1080
      }
    ]
  },
  {
    "id": "tws-22-portrait",
    "title": "22 年全系产品结合人像拍摄",
    "group": "tws",
    "folder": "TodayWellSpent拍摄案例/22 年全系产品结合人像拍摄",
    "photos": [
      {
        "id": "tws-22-portrait-0",
        "thumbSrc": "/media/thumbs/photography/tws-22-portrait/5cbafd395033.webp",
        "fullSrc": "/media/full/photography/tws-22-portrait/5cbafd395033.webp",
        "width": 1279,
        "height": 1920
      },
      {
        "id": "tws-22-portrait-1",
        "thumbSrc": "/media/thumbs/photography/tws-22-portrait/7253a8ed49d1.webp",
        "fullSrc": "/media/full/photography/tws-22-portrait/7253a8ed49d1.webp",
        "width": 1279,
        "height": 1920
      },
      {
        "id": "tws-22-portrait-2",
        "thumbSrc": "/media/thumbs/photography/tws-22-portrait/7d53ad8f3c17.webp",
        "fullSrc": "/media/full/photography/tws-22-portrait/7d53ad8f3c17.webp",
        "width": 1279,
        "height": 1920
      },
      {
        "id": "tws-22-portrait-3",
        "thumbSrc": "/media/thumbs/photography/tws-22-portrait/d9416c7edd25.webp",
        "fullSrc": "/media/full/photography/tws-22-portrait/d9416c7edd25.webp",
        "width": 1280,
        "height": 1920
      },
      {
        "id": "tws-22-portrait-4",
        "thumbSrc": "/media/thumbs/photography/tws-22-portrait/296263a99b10.webp",
        "fullSrc": "/media/full/photography/tws-22-portrait/296263a99b10.webp",
        "width": 1280,
        "height": 1920
      },
      {
        "id": "tws-22-portrait-5",
        "thumbSrc": "/media/thumbs/photography/tws-22-portrait/d42f9be1255b.webp",
        "fullSrc": "/media/full/photography/tws-22-portrait/d42f9be1255b.webp",
        "width": 1279,
        "height": 1920
      },
      {
        "id": "tws-22-portrait-6",
        "thumbSrc": "/media/thumbs/photography/tws-22-portrait/183b9253bdd8.webp",
        "fullSrc": "/media/full/photography/tws-22-portrait/183b9253bdd8.webp",
        "width": 1279,
        "height": 1920
      },
      {
        "id": "tws-22-portrait-7",
        "thumbSrc": "/media/thumbs/photography/tws-22-portrait/41a257848a5f.webp",
        "fullSrc": "/media/full/photography/tws-22-portrait/41a257848a5f.webp",
        "width": 1279,
        "height": 1920
      },
      {
        "id": "tws-22-portrait-8",
        "thumbSrc": "/media/thumbs/photography/tws-22-portrait/b0d6cf8322dd.webp",
        "fullSrc": "/media/full/photography/tws-22-portrait/b0d6cf8322dd.webp",
        "width": 1279,
        "height": 1920
      },
      {
        "id": "tws-22-portrait-9",
        "thumbSrc": "/media/thumbs/photography/tws-22-portrait/a66871c19eff.webp",
        "fullSrc": "/media/full/photography/tws-22-portrait/a66871c19eff.webp",
        "width": 1280,
        "height": 1920
      },
      {
        "id": "tws-22-portrait-10",
        "thumbSrc": "/media/thumbs/photography/tws-22-portrait/556e8531589e.webp",
        "fullSrc": "/media/full/photography/tws-22-portrait/556e8531589e.webp",
        "width": 1279,
        "height": 1920
      },
      {
        "id": "tws-22-portrait-11",
        "thumbSrc": "/media/thumbs/photography/tws-22-portrait/7be1730d4068.webp",
        "fullSrc": "/media/full/photography/tws-22-portrait/7be1730d4068.webp",
        "width": 1279,
        "height": 1920
      },
      {
        "id": "tws-22-portrait-12",
        "thumbSrc": "/media/thumbs/photography/tws-22-portrait/ed589aa904b2.webp",
        "fullSrc": "/media/full/photography/tws-22-portrait/ed589aa904b2.webp",
        "width": 1280,
        "height": 1920
      },
      {
        "id": "tws-22-portrait-13",
        "thumbSrc": "/media/thumbs/photography/tws-22-portrait/332df7551f52.webp",
        "fullSrc": "/media/full/photography/tws-22-portrait/332df7551f52.webp",
        "width": 1280,
        "height": 1920
      },
      {
        "id": "tws-22-portrait-14",
        "thumbSrc": "/media/thumbs/photography/tws-22-portrait/4d8947287ffd.webp",
        "fullSrc": "/media/full/photography/tws-22-portrait/4d8947287ffd.webp",
        "width": 1280,
        "height": 1920
      },
      {
        "id": "tws-22-portrait-15",
        "thumbSrc": "/media/thumbs/photography/tws-22-portrait/2bfe90298ed5.webp",
        "fullSrc": "/media/full/photography/tws-22-portrait/2bfe90298ed5.webp",
        "width": 1280,
        "height": 1920
      },
      {
        "id": "tws-22-portrait-16",
        "thumbSrc": "/media/thumbs/photography/tws-22-portrait/78d35575c309.webp",
        "fullSrc": "/media/full/photography/tws-22-portrait/78d35575c309.webp",
        "width": 1280,
        "height": 1920
      },
      {
        "id": "tws-22-portrait-17",
        "thumbSrc": "/media/thumbs/photography/tws-22-portrait/9d92635179f0.webp",
        "fullSrc": "/media/full/photography/tws-22-portrait/9d92635179f0.webp",
        "width": 1280,
        "height": 1920
      },
      {
        "id": "tws-22-portrait-18",
        "thumbSrc": "/media/thumbs/photography/tws-22-portrait/eeb3b5ccda03.webp",
        "fullSrc": "/media/full/photography/tws-22-portrait/eeb3b5ccda03.webp",
        "width": 1280,
        "height": 1920
      },
      {
        "id": "tws-22-portrait-19",
        "thumbSrc": "/media/thumbs/photography/tws-22-portrait/bac46c7735a6.webp",
        "fullSrc": "/media/full/photography/tws-22-portrait/bac46c7735a6.webp",
        "width": 1280,
        "height": 1920
      },
      {
        "id": "tws-22-portrait-20",
        "thumbSrc": "/media/thumbs/photography/tws-22-portrait/f6b9a2b1397a.webp",
        "fullSrc": "/media/full/photography/tws-22-portrait/f6b9a2b1397a.webp",
        "width": 1280,
        "height": 1920
      },
      {
        "id": "tws-22-portrait-21",
        "thumbSrc": "/media/thumbs/photography/tws-22-portrait/cd00033a83d3.webp",
        "fullSrc": "/media/full/photography/tws-22-portrait/cd00033a83d3.webp",
        "width": 1280,
        "height": 1920
      },
      {
        "id": "tws-22-portrait-22",
        "thumbSrc": "/media/thumbs/photography/tws-22-portrait/0aec86f6581e.webp",
        "fullSrc": "/media/full/photography/tws-22-portrait/0aec86f6581e.webp",
        "width": 1280,
        "height": 1920
      },
      {
        "id": "tws-22-portrait-23",
        "thumbSrc": "/media/thumbs/photography/tws-22-portrait/0b13d05d1063.webp",
        "fullSrc": "/media/full/photography/tws-22-portrait/0b13d05d1063.webp",
        "width": 1280,
        "height": 1920
      },
      {
        "id": "tws-22-portrait-24",
        "thumbSrc": "/media/thumbs/photography/tws-22-portrait/208b67c35d55.webp",
        "fullSrc": "/media/full/photography/tws-22-portrait/208b67c35d55.webp",
        "width": 1280,
        "height": 1920
      },
      {
        "id": "tws-22-portrait-25",
        "thumbSrc": "/media/thumbs/photography/tws-22-portrait/dcd426b81b3f.webp",
        "fullSrc": "/media/full/photography/tws-22-portrait/dcd426b81b3f.webp",
        "width": 1280,
        "height": 1920
      },
      {
        "id": "tws-22-portrait-26",
        "thumbSrc": "/media/thumbs/photography/tws-22-portrait/e6b278c6233e.webp",
        "fullSrc": "/media/full/photography/tws-22-portrait/e6b278c6233e.webp",
        "width": 1280,
        "height": 1920
      },
      {
        "id": "tws-22-portrait-27",
        "thumbSrc": "/media/thumbs/photography/tws-22-portrait/3f57ddfe3e17.webp",
        "fullSrc": "/media/full/photography/tws-22-portrait/3f57ddfe3e17.webp",
        "width": 1280,
        "height": 1920
      }
    ]
  },
  {
    "id": "tws-23-portrait",
    "title": "23 年全系产品结合人像拍摄",
    "group": "tws",
    "folder": "TodayWellSpent拍摄案例/23 年全系产品结合人像拍摄",
    "photos": [
      {
        "id": "tws-23-portrait-0",
        "thumbSrc": "/media/thumbs/photography/tws-23-portrait/0eb816c753a9.webp",
        "fullSrc": "/media/full/photography/tws-23-portrait/0eb816c753a9.webp",
        "width": 1280,
        "height": 1920
      },
      {
        "id": "tws-23-portrait-1",
        "thumbSrc": "/media/thumbs/photography/tws-23-portrait/98a95c59432a.webp",
        "fullSrc": "/media/full/photography/tws-23-portrait/98a95c59432a.webp",
        "width": 1280,
        "height": 1920
      },
      {
        "id": "tws-23-portrait-2",
        "thumbSrc": "/media/thumbs/photography/tws-23-portrait/c16eae13c91f.webp",
        "fullSrc": "/media/full/photography/tws-23-portrait/c16eae13c91f.webp",
        "width": 1280,
        "height": 1920
      },
      {
        "id": "tws-23-portrait-3",
        "thumbSrc": "/media/thumbs/photography/tws-23-portrait/c4812d50e023.webp",
        "fullSrc": "/media/full/photography/tws-23-portrait/c4812d50e023.webp",
        "width": 1280,
        "height": 1920
      },
      {
        "id": "tws-23-portrait-4",
        "thumbSrc": "/media/thumbs/photography/tws-23-portrait/b5d6365305d7.webp",
        "fullSrc": "/media/full/photography/tws-23-portrait/b5d6365305d7.webp",
        "width": 1280,
        "height": 1920
      },
      {
        "id": "tws-23-portrait-5",
        "thumbSrc": "/media/thumbs/photography/tws-23-portrait/776a65a1048d.webp",
        "fullSrc": "/media/full/photography/tws-23-portrait/776a65a1048d.webp",
        "width": 1280,
        "height": 1920
      },
      {
        "id": "tws-23-portrait-6",
        "thumbSrc": "/media/thumbs/photography/tws-23-portrait/bb116e1b57e1.webp",
        "fullSrc": "/media/full/photography/tws-23-portrait/bb116e1b57e1.webp",
        "width": 1280,
        "height": 1920
      },
      {
        "id": "tws-23-portrait-7",
        "thumbSrc": "/media/thumbs/photography/tws-23-portrait/9b8f7c0f1ad8.webp",
        "fullSrc": "/media/full/photography/tws-23-portrait/9b8f7c0f1ad8.webp",
        "width": 1280,
        "height": 1920
      },
      {
        "id": "tws-23-portrait-8",
        "thumbSrc": "/media/thumbs/photography/tws-23-portrait/92fee7435afb.webp",
        "fullSrc": "/media/full/photography/tws-23-portrait/92fee7435afb.webp",
        "width": 1280,
        "height": 1920
      },
      {
        "id": "tws-23-portrait-9",
        "thumbSrc": "/media/thumbs/photography/tws-23-portrait/390abf616855.webp",
        "fullSrc": "/media/full/photography/tws-23-portrait/390abf616855.webp",
        "width": 1280,
        "height": 1920
      },
      {
        "id": "tws-23-portrait-10",
        "thumbSrc": "/media/thumbs/photography/tws-23-portrait/e77bdaa7c545.webp",
        "fullSrc": "/media/full/photography/tws-23-portrait/e77bdaa7c545.webp",
        "width": 1280,
        "height": 1920
      },
      {
        "id": "tws-23-portrait-11",
        "thumbSrc": "/media/thumbs/photography/tws-23-portrait/59a02cf7f3e4.webp",
        "fullSrc": "/media/full/photography/tws-23-portrait/59a02cf7f3e4.webp",
        "width": 1280,
        "height": 1920
      },
      {
        "id": "tws-23-portrait-12",
        "thumbSrc": "/media/thumbs/photography/tws-23-portrait/93015a58208b.webp",
        "fullSrc": "/media/full/photography/tws-23-portrait/93015a58208b.webp",
        "width": 1280,
        "height": 1920
      },
      {
        "id": "tws-23-portrait-13",
        "thumbSrc": "/media/thumbs/photography/tws-23-portrait/9558e2bdd29a.webp",
        "fullSrc": "/media/full/photography/tws-23-portrait/9558e2bdd29a.webp",
        "width": 1280,
        "height": 1920
      },
      {
        "id": "tws-23-portrait-14",
        "thumbSrc": "/media/thumbs/photography/tws-23-portrait/667be7759254.webp",
        "fullSrc": "/media/full/photography/tws-23-portrait/667be7759254.webp",
        "width": 1280,
        "height": 1920
      },
      {
        "id": "tws-23-portrait-15",
        "thumbSrc": "/media/thumbs/photography/tws-23-portrait/64123fc8f889.webp",
        "fullSrc": "/media/full/photography/tws-23-portrait/64123fc8f889.webp",
        "width": 1280,
        "height": 1920
      },
      {
        "id": "tws-23-portrait-16",
        "thumbSrc": "/media/thumbs/photography/tws-23-portrait/a0d7cf9a52c7.webp",
        "fullSrc": "/media/full/photography/tws-23-portrait/a0d7cf9a52c7.webp",
        "width": 1280,
        "height": 1920
      },
      {
        "id": "tws-23-portrait-17",
        "thumbSrc": "/media/thumbs/photography/tws-23-portrait/758b42bc48c2.webp",
        "fullSrc": "/media/full/photography/tws-23-portrait/758b42bc48c2.webp",
        "width": 1280,
        "height": 1920
      },
      {
        "id": "tws-23-portrait-18",
        "thumbSrc": "/media/thumbs/photography/tws-23-portrait/05a20bb04a18.webp",
        "fullSrc": "/media/full/photography/tws-23-portrait/05a20bb04a18.webp",
        "width": 1280,
        "height": 1920
      },
      {
        "id": "tws-23-portrait-19",
        "thumbSrc": "/media/thumbs/photography/tws-23-portrait/83693c38f04c.webp",
        "fullSrc": "/media/full/photography/tws-23-portrait/83693c38f04c.webp",
        "width": 1280,
        "height": 1920
      },
      {
        "id": "tws-23-portrait-20",
        "thumbSrc": "/media/thumbs/photography/tws-23-portrait/96ddf1d578f0.webp",
        "fullSrc": "/media/full/photography/tws-23-portrait/96ddf1d578f0.webp",
        "width": 1280,
        "height": 1920
      },
      {
        "id": "tws-23-portrait-21",
        "thumbSrc": "/media/thumbs/photography/tws-23-portrait/4928d050f6b5.webp",
        "fullSrc": "/media/full/photography/tws-23-portrait/4928d050f6b5.webp",
        "width": 1280,
        "height": 1920
      },
      {
        "id": "tws-23-portrait-22",
        "thumbSrc": "/media/thumbs/photography/tws-23-portrait/26ed53108ee3.webp",
        "fullSrc": "/media/full/photography/tws-23-portrait/26ed53108ee3.webp",
        "width": 1280,
        "height": 1920
      },
      {
        "id": "tws-23-portrait-23",
        "thumbSrc": "/media/thumbs/photography/tws-23-portrait/dc168304ce68.webp",
        "fullSrc": "/media/full/photography/tws-23-portrait/dc168304ce68.webp",
        "width": 1280,
        "height": 1920
      }
    ]
  },
  {
    "id": "tws-23-xmas",
    "title": "23 年圣诞 Campaign 拍摄",
    "group": "tws",
    "folder": "TodayWellSpent拍摄案例/23 年圣诞 Campaign 拍摄",
    "photos": [
      {
        "id": "tws-23-xmas-0",
        "thumbSrc": "/media/thumbs/photography/tws-23-xmas/9803a65fbad1.webp",
        "fullSrc": "/media/full/photography/tws-23-xmas/9803a65fbad1.webp",
        "width": 1441,
        "height": 1920
      },
      {
        "id": "tws-23-xmas-1",
        "thumbSrc": "/media/thumbs/photography/tws-23-xmas/ad6802fd61eb.webp",
        "fullSrc": "/media/full/photography/tws-23-xmas/ad6802fd61eb.webp",
        "width": 1440,
        "height": 1920
      },
      {
        "id": "tws-23-xmas-2",
        "thumbSrc": "/media/thumbs/photography/tws-23-xmas/e3cef036ea20.webp",
        "fullSrc": "/media/full/photography/tws-23-xmas/e3cef036ea20.webp",
        "width": 1441,
        "height": 1920
      },
      {
        "id": "tws-23-xmas-3",
        "thumbSrc": "/media/thumbs/photography/tws-23-xmas/329874b6ea56.webp",
        "fullSrc": "/media/full/photography/tws-23-xmas/329874b6ea56.webp",
        "width": 1440,
        "height": 1920
      },
      {
        "id": "tws-23-xmas-4",
        "thumbSrc": "/media/thumbs/photography/tws-23-xmas/aabc03547cca.webp",
        "fullSrc": "/media/full/photography/tws-23-xmas/aabc03547cca.webp",
        "width": 1280,
        "height": 1920
      },
      {
        "id": "tws-23-xmas-5",
        "thumbSrc": "/media/thumbs/photography/tws-23-xmas/a3584dad230c.webp",
        "fullSrc": "/media/full/photography/tws-23-xmas/a3584dad230c.webp",
        "width": 1280,
        "height": 1920
      },
      {
        "id": "tws-23-xmas-6",
        "thumbSrc": "/media/thumbs/photography/tws-23-xmas/3e3b9b183274.webp",
        "fullSrc": "/media/full/photography/tws-23-xmas/3e3b9b183274.webp",
        "width": 1280,
        "height": 1920
      },
      {
        "id": "tws-23-xmas-7",
        "thumbSrc": "/media/thumbs/photography/tws-23-xmas/bc5a3e8e153d.webp",
        "fullSrc": "/media/full/photography/tws-23-xmas/bc5a3e8e153d.webp",
        "width": 1280,
        "height": 1920
      }
    ]
  },
  {
    "id": "tws-lamy",
    "title": "Lamy联名笔拍摄",
    "group": "tws",
    "folder": "TodayWellSpent拍摄案例/Lamy联名笔拍摄",
    "photos": [
      {
        "id": "tws-lamy-0",
        "thumbSrc": "/media/thumbs/photography/tws-lamy/a7bed5b9e159.webp",
        "fullSrc": "/media/full/photography/tws-lamy/a7bed5b9e159.webp",
        "width": 1441,
        "height": 1920
      },
      {
        "id": "tws-lamy-1",
        "thumbSrc": "/media/thumbs/photography/tws-lamy/d8cf094a5d1a.webp",
        "fullSrc": "/media/full/photography/tws-lamy/d8cf094a5d1a.webp",
        "width": 1441,
        "height": 1920
      },
      {
        "id": "tws-lamy-2",
        "thumbSrc": "/media/thumbs/photography/tws-lamy/a2bca712f192.webp",
        "fullSrc": "/media/full/photography/tws-lamy/a2bca712f192.webp",
        "width": 1441,
        "height": 1920
      },
      {
        "id": "tws-lamy-3",
        "thumbSrc": "/media/thumbs/photography/tws-lamy/0ba5d2dd1ea7.webp",
        "fullSrc": "/media/full/photography/tws-lamy/0ba5d2dd1ea7.webp",
        "width": 1440,
        "height": 1920
      },
      {
        "id": "tws-lamy-4",
        "thumbSrc": "/media/thumbs/photography/tws-lamy/35b9542f1301.webp",
        "fullSrc": "/media/full/photography/tws-lamy/35b9542f1301.webp",
        "width": 1441,
        "height": 1920
      },
      {
        "id": "tws-lamy-5",
        "thumbSrc": "/media/thumbs/photography/tws-lamy/b5312db75955.webp",
        "fullSrc": "/media/full/photography/tws-lamy/b5312db75955.webp",
        "width": 1441,
        "height": 1920
      },
      {
        "id": "tws-lamy-6",
        "thumbSrc": "/media/thumbs/photography/tws-lamy/0b570e080777.webp",
        "fullSrc": "/media/full/photography/tws-lamy/0b570e080777.webp",
        "width": 1441,
        "height": 1920
      },
      {
        "id": "tws-lamy-7",
        "thumbSrc": "/media/thumbs/photography/tws-lamy/bb6f018b2527.webp",
        "fullSrc": "/media/full/photography/tws-lamy/bb6f018b2527.webp",
        "width": 1441,
        "height": 1920
      },
      {
        "id": "tws-lamy-8",
        "thumbSrc": "/media/thumbs/photography/tws-lamy/d044a6659afb.webp",
        "fullSrc": "/media/full/photography/tws-lamy/d044a6659afb.webp",
        "width": 1441,
        "height": 1920
      },
      {
        "id": "tws-lamy-9",
        "thumbSrc": "/media/thumbs/photography/tws-lamy/7e662191f39f.webp",
        "fullSrc": "/media/full/photography/tws-lamy/7e662191f39f.webp",
        "width": 1441,
        "height": 1920
      },
      {
        "id": "tws-lamy-10",
        "thumbSrc": "/media/thumbs/photography/tws-lamy/b9edb234e4c1.webp",
        "fullSrc": "/media/full/photography/tws-lamy/b9edb234e4c1.webp",
        "width": 1920,
        "height": 1280
      },
      {
        "id": "tws-lamy-11",
        "thumbSrc": "/media/thumbs/photography/tws-lamy/9d3bf505182f.webp",
        "fullSrc": "/media/full/photography/tws-lamy/9d3bf505182f.webp",
        "width": 1441,
        "height": 1920
      },
      {
        "id": "tws-lamy-12",
        "thumbSrc": "/media/thumbs/photography/tws-lamy/a808395f6fb9.webp",
        "fullSrc": "/media/full/photography/tws-lamy/a808395f6fb9.webp",
        "width": 1441,
        "height": 1920
      },
      {
        "id": "tws-lamy-13",
        "thumbSrc": "/media/thumbs/photography/tws-lamy/54d4319402fc.webp",
        "fullSrc": "/media/full/photography/tws-lamy/54d4319402fc.webp",
        "width": 1441,
        "height": 1920
      }
    ]
  },
  {
    "id": "tws-water-cup",
    "title": "好好喝水杯拍摄",
    "group": "tws",
    "folder": "TodayWellSpent拍摄案例/好好喝水杯拍摄",
    "photos": [
      {
        "id": "tws-water-cup-0",
        "thumbSrc": "/media/thumbs/photography/tws-water-cup/ad6b42c387bc.webp",
        "fullSrc": "/media/full/photography/tws-water-cup/ad6b42c387bc.webp",
        "width": 1279,
        "height": 1920
      },
      {
        "id": "tws-water-cup-1",
        "thumbSrc": "/media/thumbs/photography/tws-water-cup/efd8a3e442f7.webp",
        "fullSrc": "/media/full/photography/tws-water-cup/efd8a3e442f7.webp",
        "width": 1279,
        "height": 1920
      },
      {
        "id": "tws-water-cup-2",
        "thumbSrc": "/media/thumbs/photography/tws-water-cup/a26d26ffa0f9.webp",
        "fullSrc": "/media/full/photography/tws-water-cup/a26d26ffa0f9.webp",
        "width": 1280,
        "height": 1920
      },
      {
        "id": "tws-water-cup-3",
        "thumbSrc": "/media/thumbs/photography/tws-water-cup/9c18fc0c11ca.webp",
        "fullSrc": "/media/full/photography/tws-water-cup/9c18fc0c11ca.webp",
        "width": 1279,
        "height": 1920
      },
      {
        "id": "tws-water-cup-4",
        "thumbSrc": "/media/thumbs/photography/tws-water-cup/23b06ae432a1.webp",
        "fullSrc": "/media/full/photography/tws-water-cup/23b06ae432a1.webp",
        "width": 1280,
        "height": 1920
      },
      {
        "id": "tws-water-cup-5",
        "thumbSrc": "/media/thumbs/photography/tws-water-cup/46fcd3922671.webp",
        "fullSrc": "/media/full/photography/tws-water-cup/46fcd3922671.webp",
        "width": 1279,
        "height": 1920
      },
      {
        "id": "tws-water-cup-6",
        "thumbSrc": "/media/thumbs/photography/tws-water-cup/01d4c1449f31.webp",
        "fullSrc": "/media/full/photography/tws-water-cup/01d4c1449f31.webp",
        "width": 1279,
        "height": 1920
      }
    ]
  },
  {
    "id": "tws-handbook",
    "title": "好好生活手册拍摄",
    "group": "tws",
    "folder": "TodayWellSpent拍摄案例/好好生活手册拍摄",
    "photos": [
      {
        "id": "tws-handbook-0",
        "thumbSrc": "/media/thumbs/photography/tws-handbook/c66eae503636.webp",
        "fullSrc": "/media/full/photography/tws-handbook/c66eae503636.webp",
        "width": 1580,
        "height": 1580
      },
      {
        "id": "tws-handbook-1",
        "thumbSrc": "/media/thumbs/photography/tws-handbook/c51f1b1eb225.webp",
        "fullSrc": "/media/full/photography/tws-handbook/c51f1b1eb225.webp",
        "width": 1591,
        "height": 1591
      },
      {
        "id": "tws-handbook-2",
        "thumbSrc": "/media/thumbs/photography/tws-handbook/e78a1bb58b09.webp",
        "fullSrc": "/media/full/photography/tws-handbook/e78a1bb58b09.webp",
        "width": 1666,
        "height": 1666
      },
      {
        "id": "tws-handbook-3",
        "thumbSrc": "/media/thumbs/photography/tws-handbook/f14b0fc3363f.webp",
        "fullSrc": "/media/full/photography/tws-handbook/f14b0fc3363f.webp",
        "width": 1639,
        "height": 1639
      },
      {
        "id": "tws-handbook-4",
        "thumbSrc": "/media/thumbs/photography/tws-handbook/972422738e14.webp",
        "fullSrc": "/media/full/photography/tws-handbook/972422738e14.webp",
        "width": 1578,
        "height": 1578
      },
      {
        "id": "tws-handbook-5",
        "thumbSrc": "/media/thumbs/photography/tws-handbook/aa63e7f1f0ae.webp",
        "fullSrc": "/media/full/photography/tws-handbook/aa63e7f1f0ae.webp",
        "width": 1549,
        "height": 1549
      },
      {
        "id": "tws-handbook-6",
        "thumbSrc": "/media/thumbs/photography/tws-handbook/fd942b18e1a6.webp",
        "fullSrc": "/media/full/photography/tws-handbook/fd942b18e1a6.webp",
        "width": 1571,
        "height": 1571
      },
      {
        "id": "tws-handbook-7",
        "thumbSrc": "/media/thumbs/photography/tws-handbook/4c90626f0b14.webp",
        "fullSrc": "/media/full/photography/tws-handbook/4c90626f0b14.webp",
        "width": 1551,
        "height": 1551
      },
      {
        "id": "tws-handbook-8",
        "thumbSrc": "/media/thumbs/photography/tws-handbook/60d5f16d8c49.webp",
        "fullSrc": "/media/full/photography/tws-handbook/60d5f16d8c49.webp",
        "width": 1534,
        "height": 1534
      }
    ]
  },
  {
    "id": "tws-oil",
    "title": "好好睡精油",
    "group": "tws",
    "folder": "TodayWellSpent拍摄案例/好好睡精油",
    "photos": [
      {
        "id": "tws-oil-0",
        "thumbSrc": "/media/thumbs/photography/tws-oil/ebbf9961c9fa.webp",
        "fullSrc": "/media/full/photography/tws-oil/ebbf9961c9fa.webp",
        "width": 1280,
        "height": 1920
      },
      {
        "id": "tws-oil-1",
        "thumbSrc": "/media/thumbs/photography/tws-oil/7537905724fc.webp",
        "fullSrc": "/media/full/photography/tws-oil/7537905724fc.webp",
        "width": 1280,
        "height": 1920
      },
      {
        "id": "tws-oil-2",
        "thumbSrc": "/media/thumbs/photography/tws-oil/e03033e22e89.webp",
        "fullSrc": "/media/full/photography/tws-oil/e03033e22e89.webp",
        "width": 1280,
        "height": 1920
      },
      {
        "id": "tws-oil-3",
        "thumbSrc": "/media/thumbs/photography/tws-oil/558f3db50c1d.webp",
        "fullSrc": "/media/full/photography/tws-oil/558f3db50c1d.webp",
        "width": 1280,
        "height": 1920
      },
      {
        "id": "tws-oil-4",
        "thumbSrc": "/media/thumbs/photography/tws-oil/7f64b8f84fba.webp",
        "fullSrc": "/media/full/photography/tws-oil/7f64b8f84fba.webp",
        "width": 1280,
        "height": 1920
      },
      {
        "id": "tws-oil-5",
        "thumbSrc": "/media/thumbs/photography/tws-oil/f867620e4f61.webp",
        "fullSrc": "/media/full/photography/tws-oil/f867620e4f61.webp",
        "width": 1280,
        "height": 1920
      },
      {
        "id": "tws-oil-6",
        "thumbSrc": "/media/thumbs/photography/tws-oil/f5b91ba2c541.webp",
        "fullSrc": "/media/full/photography/tws-oil/f5b91ba2c541.webp",
        "width": 1279,
        "height": 1920
      },
      {
        "id": "tws-oil-7",
        "thumbSrc": "/media/thumbs/photography/tws-oil/cddaae976eec.webp",
        "fullSrc": "/media/full/photography/tws-oil/cddaae976eec.webp",
        "width": 1280,
        "height": 1920
      },
      {
        "id": "tws-oil-8",
        "thumbSrc": "/media/thumbs/photography/tws-oil/0de050557f0f.webp",
        "fullSrc": "/media/full/photography/tws-oil/0de050557f0f.webp",
        "width": 1279,
        "height": 1920
      },
      {
        "id": "tws-oil-9",
        "thumbSrc": "/media/thumbs/photography/tws-oil/ccd03301aac0.webp",
        "fullSrc": "/media/full/photography/tws-oil/ccd03301aac0.webp",
        "width": 1280,
        "height": 1920
      },
      {
        "id": "tws-oil-10",
        "thumbSrc": "/media/thumbs/photography/tws-oil/50e08fafa7bf.webp",
        "fullSrc": "/media/full/photography/tws-oil/50e08fafa7bf.webp",
        "width": 1280,
        "height": 1920
      },
      {
        "id": "tws-oil-11",
        "thumbSrc": "/media/thumbs/photography/tws-oil/a045611231ae.webp",
        "fullSrc": "/media/full/photography/tws-oil/a045611231ae.webp",
        "width": 798,
        "height": 1067
      },
      {
        "id": "tws-oil-12",
        "thumbSrc": "/media/thumbs/photography/tws-oil/4c34457cdda6.webp",
        "fullSrc": "/media/full/photography/tws-oil/4c34457cdda6.webp",
        "width": 1280,
        "height": 1920
      },
      {
        "id": "tws-oil-13",
        "thumbSrc": "/media/thumbs/photography/tws-oil/994ed22727b8.webp",
        "fullSrc": "/media/full/photography/tws-oil/994ed22727b8.webp",
        "width": 1920,
        "height": 1280
      },
      {
        "id": "tws-oil-14",
        "thumbSrc": "/media/thumbs/photography/tws-oil/785ebe2f97bb.webp",
        "fullSrc": "/media/full/photography/tws-oil/785ebe2f97bb.webp",
        "width": 1920,
        "height": 1280
      },
      {
        "id": "tws-oil-15",
        "thumbSrc": "/media/thumbs/photography/tws-oil/0a98b37617a0.webp",
        "fullSrc": "/media/full/photography/tws-oil/0a98b37617a0.webp",
        "width": 1920,
        "height": 1280
      },
      {
        "id": "tws-oil-16",
        "thumbSrc": "/media/thumbs/photography/tws-oil/ce857cdfc9d2.webp",
        "fullSrc": "/media/full/photography/tws-oil/ce857cdfc9d2.webp",
        "width": 1920,
        "height": 1280
      }
    ]
  },
  {
    "id": "tws-event",
    "title": "活动拍摄",
    "group": "tws",
    "folder": "TodayWellSpent拍摄案例/活动拍摄",
    "photos": [
      {
        "id": "tws-event-0",
        "thumbSrc": "/media/thumbs/photography/tws-event/c0e34cde98ce.webp",
        "fullSrc": "/media/full/photography/tws-event/c0e34cde98ce.webp",
        "width": 1920,
        "height": 1280
      },
      {
        "id": "tws-event-1",
        "thumbSrc": "/media/thumbs/photography/tws-event/2642f018b60c.webp",
        "fullSrc": "/media/full/photography/tws-event/2642f018b60c.webp",
        "width": 1280,
        "height": 1920
      },
      {
        "id": "tws-event-2",
        "thumbSrc": "/media/thumbs/photography/tws-event/6dfa117284eb.webp",
        "fullSrc": "/media/full/photography/tws-event/6dfa117284eb.webp",
        "width": 1920,
        "height": 1280
      },
      {
        "id": "tws-event-3",
        "thumbSrc": "/media/thumbs/photography/tws-event/514c427a12db.webp",
        "fullSrc": "/media/full/photography/tws-event/514c427a12db.webp",
        "width": 1920,
        "height": 1280
      },
      {
        "id": "tws-event-4",
        "thumbSrc": "/media/thumbs/photography/tws-event/b0d03254cd73.webp",
        "fullSrc": "/media/full/photography/tws-event/b0d03254cd73.webp",
        "width": 1280,
        "height": 1920
      },
      {
        "id": "tws-event-5",
        "thumbSrc": "/media/thumbs/photography/tws-event/ce5633c22552.webp",
        "fullSrc": "/media/full/photography/tws-event/ce5633c22552.webp",
        "width": 1920,
        "height": 1280
      },
      {
        "id": "tws-event-6",
        "thumbSrc": "/media/thumbs/photography/tws-event/72403f25143c.webp",
        "fullSrc": "/media/full/photography/tws-event/72403f25143c.webp",
        "width": 1920,
        "height": 1280
      },
      {
        "id": "tws-event-7",
        "thumbSrc": "/media/thumbs/photography/tws-event/47240720d058.webp",
        "fullSrc": "/media/full/photography/tws-event/47240720d058.webp",
        "width": 1280,
        "height": 1920
      },
      {
        "id": "tws-event-8",
        "thumbSrc": "/media/thumbs/photography/tws-event/44d6a24370db.webp",
        "fullSrc": "/media/full/photography/tws-event/44d6a24370db.webp",
        "width": 1280,
        "height": 1920
      },
      {
        "id": "tws-event-9",
        "thumbSrc": "/media/thumbs/photography/tws-event/84b647ec6779.webp",
        "fullSrc": "/media/full/photography/tws-event/84b647ec6779.webp",
        "width": 1920,
        "height": 1280
      },
      {
        "id": "tws-event-10",
        "thumbSrc": "/media/thumbs/photography/tws-event/0db07ce12e2e.webp",
        "fullSrc": "/media/full/photography/tws-event/0db07ce12e2e.webp",
        "width": 1920,
        "height": 1279
      },
      {
        "id": "tws-event-11",
        "thumbSrc": "/media/thumbs/photography/tws-event/c12ee5fc6463.webp",
        "fullSrc": "/media/full/photography/tws-event/c12ee5fc6463.webp",
        "width": 1280,
        "height": 1920
      },
      {
        "id": "tws-event-12",
        "thumbSrc": "/media/thumbs/photography/tws-event/59f01d929797.webp",
        "fullSrc": "/media/full/photography/tws-event/59f01d929797.webp",
        "width": 1920,
        "height": 1280
      },
      {
        "id": "tws-event-13",
        "thumbSrc": "/media/thumbs/photography/tws-event/aff9db3064fd.webp",
        "fullSrc": "/media/full/photography/tws-event/aff9db3064fd.webp",
        "width": 1920,
        "height": 1280
      },
      {
        "id": "tws-event-14",
        "thumbSrc": "/media/thumbs/photography/tws-event/c925d1ebc234.webp",
        "fullSrc": "/media/full/photography/tws-event/c925d1ebc234.webp",
        "width": 1920,
        "height": 1280
      },
      {
        "id": "tws-event-15",
        "thumbSrc": "/media/thumbs/photography/tws-event/ecf9a35172db.webp",
        "fullSrc": "/media/full/photography/tws-event/ecf9a35172db.webp",
        "width": 1280,
        "height": 1920
      },
      {
        "id": "tws-event-16",
        "thumbSrc": "/media/thumbs/photography/tws-event/8d9683ed4402.webp",
        "fullSrc": "/media/full/photography/tws-event/8d9683ed4402.webp",
        "width": 1920,
        "height": 1278
      },
      {
        "id": "tws-event-17",
        "thumbSrc": "/media/thumbs/photography/tws-event/03e41327a2d5.webp",
        "fullSrc": "/media/full/photography/tws-event/03e41327a2d5.webp",
        "width": 1280,
        "height": 1920
      },
      {
        "id": "tws-event-18",
        "thumbSrc": "/media/thumbs/photography/tws-event/2f6185db2893.webp",
        "fullSrc": "/media/full/photography/tws-event/2f6185db2893.webp",
        "width": 1920,
        "height": 1280
      },
      {
        "id": "tws-event-19",
        "thumbSrc": "/media/thumbs/photography/tws-event/a33d4798f033.webp",
        "fullSrc": "/media/full/photography/tws-event/a33d4798f033.webp",
        "width": 1920,
        "height": 1279
      },
      {
        "id": "tws-event-20",
        "thumbSrc": "/media/thumbs/photography/tws-event/e0515155ba3d.webp",
        "fullSrc": "/media/full/photography/tws-event/e0515155ba3d.webp",
        "width": 1279,
        "height": 1920
      },
      {
        "id": "tws-event-21",
        "thumbSrc": "/media/thumbs/photography/tws-event/5840d777530a.webp",
        "fullSrc": "/media/full/photography/tws-event/5840d777530a.webp",
        "width": 1280,
        "height": 1920
      },
      {
        "id": "tws-event-22",
        "thumbSrc": "/media/thumbs/photography/tws-event/cb758e1db4de.webp",
        "fullSrc": "/media/full/photography/tws-event/cb758e1db4de.webp",
        "width": 1440,
        "height": 1920
      },
      {
        "id": "tws-event-23",
        "thumbSrc": "/media/thumbs/photography/tws-event/a50ffe3013ff.webp",
        "fullSrc": "/media/full/photography/tws-event/a50ffe3013ff.webp",
        "width": 1440,
        "height": 1920
      },
      {
        "id": "tws-event-24",
        "thumbSrc": "/media/thumbs/photography/tws-event/8c685a7978f7.webp",
        "fullSrc": "/media/full/photography/tws-event/8c685a7978f7.webp",
        "width": 1440,
        "height": 1920
      },
      {
        "id": "tws-event-25",
        "thumbSrc": "/media/thumbs/photography/tws-event/bdc63eeec65f.webp",
        "fullSrc": "/media/full/photography/tws-event/bdc63eeec65f.webp",
        "width": 1440,
        "height": 1920
      },
      {
        "id": "tws-event-26",
        "thumbSrc": "/media/thumbs/photography/tws-event/ed5a4d72543d.webp",
        "fullSrc": "/media/full/photography/tws-event/ed5a4d72543d.webp",
        "width": 1920,
        "height": 1277
      },
      {
        "id": "tws-event-27",
        "thumbSrc": "/media/thumbs/photography/tws-event/ce6e6d470d0b.webp",
        "fullSrc": "/media/full/photography/tws-event/ce6e6d470d0b.webp",
        "width": 1281,
        "height": 1920
      },
      {
        "id": "tws-event-28",
        "thumbSrc": "/media/thumbs/photography/tws-event/b04cb961ed3a.webp",
        "fullSrc": "/media/full/photography/tws-event/b04cb961ed3a.webp",
        "width": 1279,
        "height": 1920
      },
      {
        "id": "tws-event-29",
        "thumbSrc": "/media/thumbs/photography/tws-event/e7e56016583e.webp",
        "fullSrc": "/media/full/photography/tws-event/e7e56016583e.webp",
        "width": 1920,
        "height": 1280
      },
      {
        "id": "tws-event-30",
        "thumbSrc": "/media/thumbs/photography/tws-event/9da6d03de99d.webp",
        "fullSrc": "/media/full/photography/tws-event/9da6d03de99d.webp",
        "width": 1920,
        "height": 1279
      },
      {
        "id": "tws-event-31",
        "thumbSrc": "/media/thumbs/photography/tws-event/591a50c00eb9.webp",
        "fullSrc": "/media/full/photography/tws-event/591a50c00eb9.webp",
        "width": 1280,
        "height": 1920
      },
      {
        "id": "tws-event-32",
        "thumbSrc": "/media/thumbs/photography/tws-event/6c80280c710f.webp",
        "fullSrc": "/media/full/photography/tws-event/6c80280c710f.webp",
        "width": 1920,
        "height": 1280
      },
      {
        "id": "tws-event-33",
        "thumbSrc": "/media/thumbs/photography/tws-event/11d6467d405c.webp",
        "fullSrc": "/media/full/photography/tws-event/11d6467d405c.webp",
        "width": 1920,
        "height": 1280
      }
    ]
  },
  {
    "id": "tws-social",
    "title": "社交媒体用途日常拍摄",
    "group": "tws",
    "folder": "TodayWellSpent拍摄案例/社交媒体用途日常拍摄",
    "photos": [
      {
        "id": "tws-social-0",
        "thumbSrc": "/media/thumbs/photography/tws-social/8b7a717a73a9.webp",
        "fullSrc": "/media/full/photography/tws-social/8b7a717a73a9.webp",
        "width": 1279,
        "height": 1920
      },
      {
        "id": "tws-social-1",
        "thumbSrc": "/media/thumbs/photography/tws-social/f6b4715e8c71.webp",
        "fullSrc": "/media/full/photography/tws-social/f6b4715e8c71.webp",
        "width": 1440,
        "height": 1920
      },
      {
        "id": "tws-social-2",
        "thumbSrc": "/media/thumbs/photography/tws-social/847daa6c9d39.webp",
        "fullSrc": "/media/full/photography/tws-social/847daa6c9d39.webp",
        "width": 1279,
        "height": 1920
      },
      {
        "id": "tws-social-3",
        "thumbSrc": "/media/thumbs/photography/tws-social/6420d1e000dd.webp",
        "fullSrc": "/media/full/photography/tws-social/6420d1e000dd.webp",
        "width": 1281,
        "height": 1920
      },
      {
        "id": "tws-social-4",
        "thumbSrc": "/media/thumbs/photography/tws-social/20869078e868.webp",
        "fullSrc": "/media/full/photography/tws-social/20869078e868.webp",
        "width": 1279,
        "height": 1920
      },
      {
        "id": "tws-social-5",
        "thumbSrc": "/media/thumbs/photography/tws-social/2ff727934117.webp",
        "fullSrc": "/media/full/photography/tws-social/2ff727934117.webp",
        "width": 1920,
        "height": 1279
      },
      {
        "id": "tws-social-6",
        "thumbSrc": "/media/thumbs/photography/tws-social/75ceda0bc1ff.webp",
        "fullSrc": "/media/full/photography/tws-social/75ceda0bc1ff.webp",
        "width": 1920,
        "height": 1279
      },
      {
        "id": "tws-social-7",
        "thumbSrc": "/media/thumbs/photography/tws-social/99ec41f33f36.webp",
        "fullSrc": "/media/full/photography/tws-social/99ec41f33f36.webp",
        "width": 1279,
        "height": 1920
      },
      {
        "id": "tws-social-8",
        "thumbSrc": "/media/thumbs/photography/tws-social/5cf1617340df.webp",
        "fullSrc": "/media/full/photography/tws-social/5cf1617340df.webp",
        "width": 1920,
        "height": 1279
      },
      {
        "id": "tws-social-9",
        "thumbSrc": "/media/thumbs/photography/tws-social/756d58314f88.webp",
        "fullSrc": "/media/full/photography/tws-social/756d58314f88.webp",
        "width": 1279,
        "height": 1920
      },
      {
        "id": "tws-social-10",
        "thumbSrc": "/media/thumbs/photography/tws-social/5c0820726088.webp",
        "fullSrc": "/media/full/photography/tws-social/5c0820726088.webp",
        "width": 1440,
        "height": 1920
      },
      {
        "id": "tws-social-11",
        "thumbSrc": "/media/thumbs/photography/tws-social/54b69b648b85.webp",
        "fullSrc": "/media/full/photography/tws-social/54b69b648b85.webp",
        "width": 1280,
        "height": 1920
      },
      {
        "id": "tws-social-12",
        "thumbSrc": "/media/thumbs/photography/tws-social/f932111dfd2a.webp",
        "fullSrc": "/media/full/photography/tws-social/f932111dfd2a.webp",
        "width": 1920,
        "height": 1279
      },
      {
        "id": "tws-social-13",
        "thumbSrc": "/media/thumbs/photography/tws-social/7b16f75f6983.webp",
        "fullSrc": "/media/full/photography/tws-social/7b16f75f6983.webp",
        "width": 1441,
        "height": 1920
      },
      {
        "id": "tws-social-14",
        "thumbSrc": "/media/thumbs/photography/tws-social/f8153c4f75f9.webp",
        "fullSrc": "/media/full/photography/tws-social/f8153c4f75f9.webp",
        "width": 1440,
        "height": 1920
      },
      {
        "id": "tws-social-15",
        "thumbSrc": "/media/thumbs/photography/tws-social/384e3a8f2007.webp",
        "fullSrc": "/media/full/photography/tws-social/384e3a8f2007.webp",
        "width": 1440,
        "height": 1920
      },
      {
        "id": "tws-social-16",
        "thumbSrc": "/media/thumbs/photography/tws-social/15610d5e8969.webp",
        "fullSrc": "/media/full/photography/tws-social/15610d5e8969.webp",
        "width": 1440,
        "height": 1920
      },
      {
        "id": "tws-social-17",
        "thumbSrc": "/media/thumbs/photography/tws-social/3b6c463c7ae6.webp",
        "fullSrc": "/media/full/photography/tws-social/3b6c463c7ae6.webp",
        "width": 1440,
        "height": 1920
      },
      {
        "id": "tws-social-18",
        "thumbSrc": "/media/thumbs/photography/tws-social/8fc13087eb1d.webp",
        "fullSrc": "/media/full/photography/tws-social/8fc13087eb1d.webp",
        "width": 1440,
        "height": 1920
      },
      {
        "id": "tws-social-19",
        "thumbSrc": "/media/thumbs/photography/tws-social/e957b10d04b3.webp",
        "fullSrc": "/media/full/photography/tws-social/e957b10d04b3.webp",
        "width": 1440,
        "height": 1920
      },
      {
        "id": "tws-social-20",
        "thumbSrc": "/media/thumbs/photography/tws-social/56bffb75ee3d.webp",
        "fullSrc": "/media/full/photography/tws-social/56bffb75ee3d.webp",
        "width": 1440,
        "height": 1920
      }
    ]
  },
  {
    "id": "tws-sketchbook",
    "title": "速写本拍摄",
    "group": "tws",
    "folder": "TodayWellSpent拍摄案例/速写本拍摄",
    "photos": [
      {
        "id": "tws-sketchbook-0",
        "thumbSrc": "/media/thumbs/photography/tws-sketchbook/30d935e47031.webp",
        "fullSrc": "/media/full/photography/tws-sketchbook/30d935e47031.webp",
        "width": 1920,
        "height": 1279
      },
      {
        "id": "tws-sketchbook-1",
        "thumbSrc": "/media/thumbs/photography/tws-sketchbook/dc409c6b05cf.webp",
        "fullSrc": "/media/full/photography/tws-sketchbook/dc409c6b05cf.webp",
        "width": 1440,
        "height": 1920
      },
      {
        "id": "tws-sketchbook-2",
        "thumbSrc": "/media/thumbs/photography/tws-sketchbook/f3dfd8b54f86.webp",
        "fullSrc": "/media/full/photography/tws-sketchbook/f3dfd8b54f86.webp",
        "width": 1920,
        "height": 1279
      },
      {
        "id": "tws-sketchbook-3",
        "thumbSrc": "/media/thumbs/photography/tws-sketchbook/11f6f94a151f.webp",
        "fullSrc": "/media/full/photography/tws-sketchbook/11f6f94a151f.webp",
        "width": 1920,
        "height": 1279
      },
      {
        "id": "tws-sketchbook-4",
        "thumbSrc": "/media/thumbs/photography/tws-sketchbook/881ab3e59e78.webp",
        "fullSrc": "/media/full/photography/tws-sketchbook/881ab3e59e78.webp",
        "width": 1920,
        "height": 1279
      },
      {
        "id": "tws-sketchbook-5",
        "thumbSrc": "/media/thumbs/photography/tws-sketchbook/de2e977ae691.webp",
        "fullSrc": "/media/full/photography/tws-sketchbook/de2e977ae691.webp",
        "width": 1920,
        "height": 1279
      },
      {
        "id": "tws-sketchbook-6",
        "thumbSrc": "/media/thumbs/photography/tws-sketchbook/3d12e015bf5e.webp",
        "fullSrc": "/media/full/photography/tws-sketchbook/3d12e015bf5e.webp",
        "width": 1920,
        "height": 1280
      },
      {
        "id": "tws-sketchbook-7",
        "thumbSrc": "/media/thumbs/photography/tws-sketchbook/8948d16252f9.webp",
        "fullSrc": "/media/full/photography/tws-sketchbook/8948d16252f9.webp",
        "width": 1440,
        "height": 1920
      },
      {
        "id": "tws-sketchbook-8",
        "thumbSrc": "/media/thumbs/photography/tws-sketchbook/f82c95d85612.webp",
        "fullSrc": "/media/full/photography/tws-sketchbook/f82c95d85612.webp",
        "width": 1920,
        "height": 1280
      },
      {
        "id": "tws-sketchbook-9",
        "thumbSrc": "/media/thumbs/photography/tws-sketchbook/12588327fcf3.webp",
        "fullSrc": "/media/full/photography/tws-sketchbook/12588327fcf3.webp",
        "width": 1920,
        "height": 1279
      },
      {
        "id": "tws-sketchbook-10",
        "thumbSrc": "/media/thumbs/photography/tws-sketchbook/0db2c8b0c63b.webp",
        "fullSrc": "/media/full/photography/tws-sketchbook/0db2c8b0c63b.webp",
        "width": 1440,
        "height": 1920
      },
      {
        "id": "tws-sketchbook-11",
        "thumbSrc": "/media/thumbs/photography/tws-sketchbook/484676265aa8.webp",
        "fullSrc": "/media/full/photography/tws-sketchbook/484676265aa8.webp",
        "width": 1920,
        "height": 1279
      },
      {
        "id": "tws-sketchbook-12",
        "thumbSrc": "/media/thumbs/photography/tws-sketchbook/f2406f6e1e80.webp",
        "fullSrc": "/media/full/photography/tws-sketchbook/f2406f6e1e80.webp",
        "width": 1920,
        "height": 1279
      },
      {
        "id": "tws-sketchbook-13",
        "thumbSrc": "/media/thumbs/photography/tws-sketchbook/ae3f6aa7e945.webp",
        "fullSrc": "/media/full/photography/tws-sketchbook/ae3f6aa7e945.webp",
        "width": 1920,
        "height": 1279
      },
      {
        "id": "tws-sketchbook-14",
        "thumbSrc": "/media/thumbs/photography/tws-sketchbook/e9621d74e973.webp",
        "fullSrc": "/media/full/photography/tws-sketchbook/e9621d74e973.webp",
        "width": 1440,
        "height": 1920
      },
      {
        "id": "tws-sketchbook-15",
        "thumbSrc": "/media/thumbs/photography/tws-sketchbook/9253a18b3bf0.webp",
        "fullSrc": "/media/full/photography/tws-sketchbook/9253a18b3bf0.webp",
        "width": 1440,
        "height": 1920
      },
      {
        "id": "tws-sketchbook-16",
        "thumbSrc": "/media/thumbs/photography/tws-sketchbook/38fbccc86281.webp",
        "fullSrc": "/media/full/photography/tws-sketchbook/38fbccc86281.webp",
        "width": 1440,
        "height": 1920
      },
      {
        "id": "tws-sketchbook-17",
        "thumbSrc": "/media/thumbs/photography/tws-sketchbook/678a46ff1fd9.webp",
        "fullSrc": "/media/full/photography/tws-sketchbook/678a46ff1fd9.webp",
        "width": 1440,
        "height": 1920
      },
      {
        "id": "tws-sketchbook-18",
        "thumbSrc": "/media/thumbs/photography/tws-sketchbook/af51db270b0c.webp",
        "fullSrc": "/media/full/photography/tws-sketchbook/af51db270b0c.webp",
        "width": 1920,
        "height": 1280
      },
      {
        "id": "tws-sketchbook-19",
        "thumbSrc": "/media/thumbs/photography/tws-sketchbook/93f133ec7986.webp",
        "fullSrc": "/media/full/photography/tws-sketchbook/93f133ec7986.webp",
        "width": 1920,
        "height": 1279
      },
      {
        "id": "tws-sketchbook-20",
        "thumbSrc": "/media/thumbs/photography/tws-sketchbook/66a2ba340705.webp",
        "fullSrc": "/media/full/photography/tws-sketchbook/66a2ba340705.webp",
        "width": 1920,
        "height": 1280
      },
      {
        "id": "tws-sketchbook-21",
        "thumbSrc": "/media/thumbs/photography/tws-sketchbook/9ffbfd4db748.webp",
        "fullSrc": "/media/full/photography/tws-sketchbook/9ffbfd4db748.webp",
        "width": 1439,
        "height": 1920
      },
      {
        "id": "tws-sketchbook-22",
        "thumbSrc": "/media/thumbs/photography/tws-sketchbook/89159a0186bf.webp",
        "fullSrc": "/media/full/photography/tws-sketchbook/89159a0186bf.webp",
        "width": 1440,
        "height": 1920
      },
      {
        "id": "tws-sketchbook-23",
        "thumbSrc": "/media/thumbs/photography/tws-sketchbook/d50d1807d132.webp",
        "fullSrc": "/media/full/photography/tws-sketchbook/d50d1807d132.webp",
        "width": 1440,
        "height": 1920
      },
      {
        "id": "tws-sketchbook-24",
        "thumbSrc": "/media/thumbs/photography/tws-sketchbook/d4eea2410962.webp",
        "fullSrc": "/media/full/photography/tws-sketchbook/d4eea2410962.webp",
        "width": 1440,
        "height": 1920
      },
      {
        "id": "tws-sketchbook-25",
        "thumbSrc": "/media/thumbs/photography/tws-sketchbook/bb0c46cac3fe.webp",
        "fullSrc": "/media/full/photography/tws-sketchbook/bb0c46cac3fe.webp",
        "width": 1440,
        "height": 1920
      },
      {
        "id": "tws-sketchbook-26",
        "thumbSrc": "/media/thumbs/photography/tws-sketchbook/2d7a868406f6.webp",
        "fullSrc": "/media/full/photography/tws-sketchbook/2d7a868406f6.webp",
        "width": 1920,
        "height": 1279
      },
      {
        "id": "tws-sketchbook-27",
        "thumbSrc": "/media/thumbs/photography/tws-sketchbook/38c1ad82ab18.webp",
        "fullSrc": "/media/full/photography/tws-sketchbook/38c1ad82ab18.webp",
        "width": 1920,
        "height": 1279
      },
      {
        "id": "tws-sketchbook-28",
        "thumbSrc": "/media/thumbs/photography/tws-sketchbook/36ca825654bb.webp",
        "fullSrc": "/media/full/photography/tws-sketchbook/36ca825654bb.webp",
        "width": 1920,
        "height": 1281
      },
      {
        "id": "tws-sketchbook-29",
        "thumbSrc": "/media/thumbs/photography/tws-sketchbook/9927e4aef4c1.webp",
        "fullSrc": "/media/full/photography/tws-sketchbook/9927e4aef4c1.webp",
        "width": 1440,
        "height": 1920
      }
    ]
  }
];

export const DEFAULT_SIX_PHOTOS: FilmPhotoCard[] = photoProjects.slice(0, 6).map((proj) => ({
  projectId: proj.id,
  projectTitle: proj.title,
  group: proj.group,
  thumbSrc: proj.photos[0]?.thumbSrc || "",
  photoIndex: 0,
}));

export function getRandomSixPhotos(): FilmPhotoCard[] {
  const shuffledProjects = photoProjects.slice();
  for (let i = shuffledProjects.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffledProjects[i], shuffledProjects[j]] = [shuffledProjects[j], shuffledProjects[i]];
  }
  return shuffledProjects.slice(0, 6).map((proj) => {
    const randomIndex = Math.floor(Math.random() * proj.photos.length);
    return {
      projectId: proj.id,
      projectTitle: proj.title,
      group: proj.group,
      thumbSrc: proj.photos[randomIndex]?.thumbSrc || "",
      photoIndex: randomIndex,
    };
  });
}
